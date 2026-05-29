use argon2::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use axum::{extract::State, http::StatusCode, Json};
use rand_core::OsRng;
use serde_json::json;
use std::sync::Arc;

use crate::{auth::sign_token, models::LoginRequest, models::RegisterRequest, AppState};

// ─── POST /api/register ───────────────────────────────────────────────────────

pub async fn register(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<RegisterRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    // Validasi username: hanya huruf kecil dan angka
    if !payload
        .username
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
    {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Username hanya boleh huruf kecil (a-z) dan angka (0-9)."})),
        ));
    }
    if payload.username.len() < 3 || payload.username.len() > 20 {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Username harus 3–20 karakter."})),
        ));
    }
    if payload.password.len() < 8 {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Password minimal 8 karakter."})),
        ));
    }
    if !payload.email.contains('@') || !payload.email.contains('.') {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Format email tidak valid."})),
        ));
    }

    // Hash password dengan Argon2
    let salt = SaltString::generate(&mut OsRng);
    let password_hash = Argon2::default()
        .hash_password(payload.password.as_bytes(), &salt)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({"error": "Gagal memproses password."})),
            )
        })?
        .to_string();

    // Insert user — pakai query non-macro agar tidak butuh DB saat compile
    #[derive(sqlx::FromRow)]
    struct InsertedUser {
        id: uuid::Uuid,
        username: String,
    }

    let row = sqlx::query_as::<_, InsertedUser>(
        "INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username",
    )
    .bind(&payload.username)
    .bind(payload.email.to_lowercase())
    .bind(&password_hash)
    .fetch_one(&state.pool)
    .await
    .map_err(|e| {
        let msg = e.to_string();
        if msg.contains("unique") || msg.contains("duplicate") || msg.contains("23505") {
            (
                StatusCode::CONFLICT,
                Json(json!({"error": "Username atau email sudah digunakan."})),
            )
        } else {
            eprintln!("[register] DB error: {e}");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({"error": "Gagal mendaftar. Coba lagi."})),
            )
        }
    })?;

    let token = sign_token(row.id, &row.username, &state.jwt_secret).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal membuat sesi."})),
        )
    })?;

    println!("✅ Akun baru: @{}", row.username);
    Ok(Json(json!({"token": token, "username": row.username})))
}

// ─── POST /api/login ──────────────────────────────────────────────────────────

pub async fn login(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    if payload.identifier.is_empty() || payload.password.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Username/email dan password wajib diisi."})),
        ));
    }

    #[derive(sqlx::FromRow)]
    struct UserRow {
        id: uuid::Uuid,
        username: String,
        password_hash: String,
    }

    // Cari user berdasarkan username ATAU email (case-insensitive)
    let user = sqlx::query_as::<_, UserRow>(
        "SELECT id, username, password_hash FROM users WHERE username = $1 OR email = $1",
    )
    .bind(payload.identifier.to_lowercase())
    .fetch_optional(&state.pool)
    .await
    .map_err(|e| {
        eprintln!("[login] DB error: {e}");
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Terjadi kesalahan server."})),
        )
    })?
    .ok_or((
        StatusCode::UNAUTHORIZED,
        Json(json!({"error": "Username/email atau password salah."})),
    ))?;

    // Verifikasi password
    let parsed_hash = PasswordHash::new(&user.password_hash).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Error internal server."})),
        )
    })?;

    Argon2::default()
        .verify_password(payload.password.as_bytes(), &parsed_hash)
        .map_err(|_| {
            (
                StatusCode::UNAUTHORIZED,
                Json(json!({"error": "Username/email atau password salah."})),
            )
        })?;

    let token = sign_token(user.id, &user.username, &state.jwt_secret).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Gagal membuat sesi."})),
        )
    })?;

    println!("🔑 Login: @{}", user.username);
    Ok(Json(json!({"token": token, "username": user.username})))
}
