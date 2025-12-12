from flask import Blueprint, request, jsonify, current_app
import openai

ai_bp = Blueprint("ai_bp", __name__, url_prefix="/api/ai")

@ai_bp.post("/suggest")
def suggest():
    data = request.get_json() or {}
    content = data.get("content", "")
    key = current_app.config.get("OPENAI_API_KEY")
    if key:
        try:
            openai.api_key = key
            resp = openai.Completion.create(
                model="text-davinci-003",
                prompt=f"Improve this resume summary:\n\n{content}\n\nImproved:",
                max_tokens=200,
                temperature=0.7
            )
            improved = resp.choices[0].text.strip()
            return jsonify({"suggestion": improved})
        except Exception as e:
            return jsonify({"error": "AI error", "detail": str(e)}), 500
    else:
        improved = f"Results-driven professional. {content}"
        return jsonify({"suggestion": improved})
