use axum::{
    extract::FromRequestParts,
    http::{request::Parts, StatusCode},
    Json,
};
use jsonwebtoken::{decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{future::Future, sync::Arc};
use uuid::Uuid;

use crate::AppState;

// ─── JWT Claims ─────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Claims {
    /// user_id sebagai string UUID
    pub sub: String,
    pub username: String,
    /// Unix timestamp expiry
    pub exp: usize,
    /// Unix timestamp issued-at
    pub iat: usize,
}

// ─── Sign & Verify ───────────────────────────────────────────────────────────

pub fn sign_token(
    user_id: Uuid,
    username: &str,
    secret: &str,
) -> Result<String, jsonwebtoken::errors::Error> {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs() as usize;

    let claims = Claims {
        sub: user_id.to_string(),
        username: username.to_owned(),
        exp: now + 7 * 24 * 3600, // token valid 7 hari
        iat: now,
    };

    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
}

pub fn verify_token(token: &str, secret: &str) -> Option<Claims> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::new(Algorithm::HS256),
    )
    .ok()
    .map(|data| data.claims)
}

// ─── Axum Extractor: AuthUser ─────────────────────────────────────────────────
//
// Dipakai di handler sebagai: AuthUser(claims): AuthUser
// Otomatis validasi token dari header Authorization: Bearer <token>
// Axum 0.8 menggunakan `impl Future` bukan #[async_trait]

pub struct AuthUser(pub Claims);

impl FromRequestParts<Arc<AppState>> for AuthUser {
    type Rejection = (StatusCode, Json<serde_json::Value>);

    fn from_request_parts(
        parts: &mut Parts,
        state: &Arc<AppState>,
    ) -> impl Future<Output = Result<Self, Self::Rejection>> + Send {
        // Ambil data yang perlu sebelum masuk async block
        let auth_header = parts
            .headers
            .get("authorization")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_owned();

        let jwt_secret = state.jwt_secret.clone();

        async move {
            if !auth_header.starts_with("Bearer ") {
                return Err((
                    StatusCode::UNAUTHORIZED,
                    Json(json!({"error": "Token diperlukan. Silakan login terlebih dahulu."})),
                ));
            }

            let token = &auth_header[7..];
            match verify_token(token, &jwt_secret) {
                Some(claims) => Ok(AuthUser(claims)),
                None => Err((
                    StatusCode::UNAUTHORIZED,
                    Json(json!({"error": "Token tidak valid atau sudah expired. Silakan login ulang."})),
                )),
            }
        }
    }
}
