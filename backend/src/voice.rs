//! Voice receptionist (Retell AI): starts a browser voice call with the studio's receptionist agent.
//! The site asks for a one-time access token here, so the Retell API key never reaches the browser.
//!
//! Env: RETELL_API_KEY (required for voice), RETELL_AGENT_ID (defaults to the receptionist agent).
//! Without RETELL_API_KEY the route answers 503 and the site hides nothing else.
use axum::{http::HeaderMap, http::StatusCode, Json};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    sync::{Mutex, OnceLock},
    time::{Duration, Instant},
};

const DEFAULT_AGENT: &str = "agent_7489d4f512c343cfc46845ac1d";
/// One new call per visitor every 20 s, so a script can't run up the Retell bill
const PER_IP: Duration = Duration::from_secs(20);

fn recent() -> &'static Mutex<HashMap<String, Instant>> {
    static M: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();
    M.get_or_init(|| Mutex::new(HashMap::new()))
}

fn client_ip(headers: &HeaderMap) -> String {
    headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|| "local".into())
}

/// POST /api/voice/web-call → { access_token, call_id, transport, ice_servers } (Retell v3 create-web-call)
pub async fn create_web_call(headers: HeaderMap) -> Result<Json<Value>, (StatusCode, String)> {
    let key = std::env::var("RETELL_API_KEY").map_err(|_| {
        (StatusCode::SERVICE_UNAVAILABLE, "The voice receptionist isn't set up yet.".to_string())
    })?;
    let agent = std::env::var("RETELL_AGENT_ID").unwrap_or_else(|_| DEFAULT_AGENT.into());

    {
        let ip = client_ip(&headers);
        let mut map = recent().lock().unwrap_or_else(|e| e.into_inner());
        let now = Instant::now();
        map.retain(|_, t| now.duration_since(*t) < PER_IP);
        if map.contains_key(&ip) {
            return Err((StatusCode::TOO_MANY_REQUESTS, "Please wait a moment before calling again.".into()));
        }
        map.insert(ip, now);
    }

    let res = reqwest::Client::new()
        .post("https://api.retellai.com/v3/create-web-call")
        .bearer_auth(key)
        .json(&json!({ "agent_id": agent }))
        .timeout(Duration::from_secs(15))
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("Couldn't reach the receptionist: {e}")))?;
    let status = res.status();
    let body: Value = res.json().await.unwrap_or(Value::Null);
    if !status.is_success() {
        eprintln!("retell create-web-call failed: {status} {body}");
        return Err((StatusCode::BAD_GATEWAY, "The receptionist is unavailable right now.".into()));
    }
    // v3: the browser also needs how to connect (transport) and, when given, the relay servers
    Ok(Json(json!({
        "access_token": body.get("access_token").cloned().unwrap_or(Value::Null),
        "call_id": body.get("call_id").cloned().unwrap_or(Value::Null),
        "transport": body.get("transport").cloned().unwrap_or(Value::Null),
        "ice_servers": body.get("ice_servers").cloned().unwrap_or(Value::Null),
    })))
}
