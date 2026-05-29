mod auth;
mod db;
mod handlers;
mod models;

use axum::{
    http::{HeaderName, Method},
    routing::{delete, get, patch, post},
    Json, Router,
};
use serde_json::json;
use sqlx::PgPool;
use std::sync::Arc;
use tower_http::cors::{AllowOrigin, CorsLayer};

// ─── AppState ─────────────────────────────────────────────────────────────────

pub struct AppState {
    pub pool: PgPool,
    pub jwt_secret: String,
}

// ─── Main ─────────────────────────────────────────────────────────────────────

#[tokio::main]
async fn main() {
    // 1. Load .env
    dotenvy::dotenv().ok();

    let database_url = std::env::var("DATABASE_URL")
        .expect("❌ DATABASE_URL tidak ada di .env");
    let jwt_secret = std::env::var("JWT_SECRET")
        .expect("❌ JWT_SECRET tidak ada di .env");
    let port = std::env::var("PORT").unwrap_or_else(|_| "8080".to_string());

    // 2. Koneksi ke database
    println!("🔄 Menghubungkan ke database...");
    let pool = db::create_pool(&database_url).await;
    println!("✅ Terhubung ke database!");

    // 3. Shared state
    let state = Arc::new(AppState { pool, jwt_secret });

    // 4. CORS — izinkan frontend dev Vite
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list([
            "http://localhost:5173".parse().unwrap(),
            "http://localhost:5174".parse().unwrap(),
            "http://localhost:3000".parse().unwrap(),
        ]))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([
            HeaderName::from_static("content-type"),
            HeaderName::from_static("authorization"),
        ])
        .allow_credentials(false);

    // 5. Router
    let app = Router::new()
        // Health check
        .route("/api/health", get(health))
        // Auth (publik)
        .route("/api/register", post(handlers::auth::register))
        .route("/api/login", post(handlers::auth::login))
        // Todos (protected — AuthUser extractor menangani validasi token)
        .route("/api/todos", get(handlers::todos::get_todos))
        .route("/api/todos", post(handlers::todos::create_todo))
        .route("/api/todos/{id}", patch(handlers::todos::update_todo))
        .route("/api/todos/{id}", delete(handlers::todos::delete_todo))
        .layer(cors)
        .with_state(state);

    // 6. Jalankan server
    let addr = format!("0.0.0.0:{port}");
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("🚀 Backend berjalan di http://localhost:{port}");
    println!("   POST /api/register  → daftar akun baru");
    println!("   POST /api/login     → masuk, dapat JWT");
    println!("   GET  /api/todos     → ambil todos (auth)");
    println!("   POST /api/todos     → tambah todo (auth)");
    println!("   PATCH /api/todos/:id → update todo (auth)");
    println!("   DELETE /api/todos/:id → hapus todo (auth)");

    axum::serve(listener, app).await.unwrap();
}

// ─── Handlers inline ─────────────────────────────────────────────────────────

async fn health() -> Json<serde_json::Value> {
    Json(json!({"status": "ok", "service": "daily-quests-backend"}))
}