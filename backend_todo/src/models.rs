use serde::{Deserialize, Serialize};
use uuid::Uuid;
use chrono::{DateTime, Utc, NaiveDate};

// ─── Database row structs ───────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Todo {
    pub id: Uuid,
    pub task: String,
    pub is_completed: bool,
    pub created_at: DateTime<Utc>,
    pub due_date: Option<NaiveDate>,
}


// ─── Request body structs ───────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
pub struct RegisterRequest {
    pub username: String,
    pub email: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    /// Username atau email
    pub identifier: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateTodoRequest {
    pub task: String,
    pub due_date: Option<String>, // format "YYYY-MM-DD" atau null
}

#[derive(Debug, Deserialize)]
pub struct UpdateTodoRequest {
    pub is_completed: bool,
}
