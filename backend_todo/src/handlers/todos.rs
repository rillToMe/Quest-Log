use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::NaiveDate;
use serde_json::json;
use std::sync::Arc;
use uuid::Uuid;

use crate::{
    auth::AuthUser,
    models::{CreateTodoRequest, Todo, UpdateTodoRequest},
    AppState,
};

// ─── GET /api/todos ───────────────────────────────────────────────────────────

pub async fn get_todos(
    State(state): State<Arc<AppState>>,
    AuthUser(claims): AuthUser,
) -> Result<Json<Vec<Todo>>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = parse_user_id(&claims.sub)?;

    let todos = sqlx::query_as::<_, Todo>(
        "SELECT id, task, is_completed, created_at, due_date
         FROM todos
         WHERE user_id = $1
         ORDER BY due_date ASC NULLS LAST, created_at DESC",
    )
    .bind(user_id)
    .fetch_all(&state.pool)
    .await
    .map_err(|e| {
        eprintln!("[get_todos] DB error: {e}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal mengambil data."})),
        )
    })?;

    Ok(Json(todos))
}

// ─── POST /api/todos ──────────────────────────────────────────────────────────

pub async fn create_todo(
    State(state): State<Arc<AppState>>,
    AuthUser(claims): AuthUser,
    Json(payload): Json<CreateTodoRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = parse_user_id(&claims.sub)?;

    if payload.task.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Task tidak boleh kosong."})),
        ));
    }

    // Parse due_date dari "YYYY-MM-DD" string → NaiveDate
    let due_date: Option<NaiveDate> = payload
        .due_date
        .as_deref()
        .filter(|s| !s.is_empty())
        .map(|s| {
            NaiveDate::parse_from_str(s, "%Y-%m-%d").map_err(|_| {
                (
                    StatusCode::BAD_REQUEST,
                    Json(json!({"error": "Format tanggal tidak valid. Gunakan YYYY-MM-DD."})),
                )
            })
        })
        .transpose()?;

    sqlx::query(
        "INSERT INTO todos (task, user_id, due_date) VALUES ($1, $2, $3)",
    )
    .bind(payload.task.trim())
    .bind(user_id)
    .bind(due_date)
    .execute(&state.pool)
    .await
    .map_err(|e| {
        eprintln!("[create_todo] DB error: {e}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal menyimpan todo."})),
        )
    })?;

    Ok(Json(json!({"ok": true})))
}

// ─── PATCH /api/todos/:id ─────────────────────────────────────────────────────

pub async fn update_todo(
    State(state): State<Arc<AppState>>,
    AuthUser(claims): AuthUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateTodoRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = parse_user_id(&claims.sub)?;

    let result = sqlx::query(
        "UPDATE todos SET is_completed = $1 WHERE id = $2 AND user_id = $3",
    )
    .bind(payload.is_completed)
    .bind(id)
    .bind(user_id)
    .execute(&state.pool)
    .await
    .map_err(|e| {
        eprintln!("[update_todo] DB error: {e}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal update todo."})),
        )
    })?;

    if result.rows_affected() == 0 {
        return Err((
            StatusCode::NOT_FOUND,
            Json(json!({"error": "Todo tidak ditemukan atau bukan milik kamu."})),
        ));
    }

    Ok(Json(json!({"ok": true})))
}

// ─── DELETE /api/todos/:id ────────────────────────────────────────────────────

pub async fn delete_todo(
    State(state): State<Arc<AppState>>,
    AuthUser(claims): AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = parse_user_id(&claims.sub)?;

    let result = sqlx::query(
        "DELETE FROM todos WHERE id = $1 AND user_id = $2",
    )
    .bind(id)
    .bind(user_id)
    .execute(&state.pool)
    .await
    .map_err(|e| {
        eprintln!("[delete_todo] DB error: {e}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal menghapus todo."})),
        )
    })?;

    if result.rows_affected() == 0 {
        return Err((
            StatusCode::NOT_FOUND,
            Json(json!({"error": "Todo tidak ditemukan atau bukan milik kamu."})),
        ));
    }

    Ok(Json(json!({"ok": true})))
}

// ─── Helper ───────────────────────────────────────────────────────────────────

fn parse_user_id(sub: &str) -> Result<Uuid, (StatusCode, Json<serde_json::Value>)> {
    Uuid::parse_str(sub).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "User ID tidak valid."})),
        )
    })
}
