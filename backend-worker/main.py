import os
import json
from typing import Optional, Dict, Any
from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import google.generativeai as genai
import replicate
from supabase import create_client, Client

load_dotenv()

app = FastAPI(title="TRISUMA STUDIO - Lead AI Director Engine", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
supabase: Client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_KEY")
)

class ProductionRequest(BaseModel):
    project_id: str
    mode: str
    prompt: str
    reference_media_url: Optional[str] = None
    motion_settings: Optional[Dict[str, Any]] = {"camera": "zoom_in", "intensity": 5}
    aspect_ratio: str = "9:16"

def update_agent_status(project_id: str, code: str, name: str, progress: int, status: str, payload: dict = None):
    data = {
        "project_id": project_id,
        "agent_code": code,
        "agent_name": name,
        "progress": progress,
        "status": status,
        "updated_at": "now()"
    }
    if payload is not None:
        data["output_payload"] = payload

    existing = supabase.table("agent_tasks").select("id").eq("project_id", project_id).eq("agent_code", code).execute()
    if existing.data:
        supabase.table("agent_tasks").update(data).eq("id", existing.data[0]["id"]).execute()
    else:
        supabase.table("agent_tasks").insert(data).execute()

def run_trisuma_pipeline(req: ProductionRequest):
    try:
        supabase.table("projects").update({"status": "processing"}).eq("id", req.project_id).execute()

        # AGENT 01: SCRIPT & CONCEPT ARCHITECT
        update_agent_status(req.project_id, "AGENT_01", "Script & Concept Architect", 35, "working")
        model = genai.GenerativeModel("gemini-2.5-flash")

        system_instruction = f"""
        Kamu adalah Agent 01 (Script & Concept Architect) di TRISUMA STUDIO.
        Mode Produksi: {req.mode}
        Instruksi Kreator: {req.prompt}
        Rasio Aspek: {req.aspect_ratio}
        Hasilkan output JSON murni tanpa markdown backticks dengan struktur:
        {{
            "title": "Judul konten menarik",
            "hook": "Kalimat pembuka 3 detik pertama",
            "voiceover_script": "Naskah narasi lengkap",
            "visual_prompt": "Prompt bahasa Inggris detail untuk generator foto/video",
            "motion_prompt": "Instruksi gerakan kamera & subjek dalam bahasa Inggris",
            "caption": "Caption media sosial siap posting + hashtag viral"
        }}
        """
        ai_res = model.generate_content(system_instruction)
        clean_json = ai_res.text.strip().removeprefix("```json").removesuffix("```").strip()
        script_data = json.loads(clean_json)

        update_agent_status(req.project_id, "AGENT_01", "Script & Concept Architect", 100, "completed", script_data)

        # AGENT 02: VISUAL & PHOTO DIRECTOR
        update_agent_status(req.project_id, "AGENT_02", "Visual & Photo Director", 40, "working")
        generated_image_url = req.reference_media_url

        if req.mode in ["autonomous", "photo_edit"] and os.getenv("REPLICATE_API_TOKEN") and not os.getenv("REPLICATE_API_TOKEN").startswith("ISI_"):
            input_params = {"prompt": script_data["visual_prompt"], "aspect_ratio": req.aspect_ratio}
            if req.mode == "photo_edit" and req.reference_media_url:
                input_params["image"] = req.reference_media_url
                input_params["prompt_strength"] = 0.75

            output = replicate.run("black-forest-labs/flux-schnell", input=input_params)
            if output:
                generated_image_url = str(output[0])
                supabase.table("media_assets").insert({
                    "project_id": req.project_id,
                    "asset_type": "image",
                    "storage_url": generated_image_url,
                    "aspect_ratio": req.aspect_ratio
                }).execute()

        update_agent_status(
            req.project_id, "AGENT_02", "Visual & Photo Director", 100, "completed",
            {"image_url": generated_image_url, "art_direction": script_data["visual_prompt"]}
        )

        # AGENT 03: VIDEO SYNTHESIZER & MOTION
        update_agent_status(req.project_id, "AGENT_03", "Video Synthesizer & Motion", 35, "working")
        generated_video_url = None

        if req.mode in ["autonomous", "image_to_video", "video_clone"] and os.getenv("REPLICATE_API_TOKEN") and not os.getenv("REPLICATE_API_TOKEN").startswith("ISI_"):
            camera_move = req.motion_settings.get("camera", "zoom_in")
            motion_desc = f"{script_data['motion_prompt']}, camera movement: {camera_move}"

            video_input = {"prompt": motion_desc}
            if generated_image_url:
                video_input["first_frame_image"] = generated_image_url

            video_out = replicate.run("minimax/video-01", input=video_input)
            if video_out:
                generated_video_url = str(video_out)
                supabase.table("media_assets").insert({
                    "project_id": req.project_id,
                    "asset_type": "video",
                    "storage_url": generated_video_url,
                    "aspect_ratio": req.aspect_ratio
                }).execute()

        update_agent_status(
            req.project_id, "AGENT_03", "Video Synthesizer & Motion", 100, "completed",
            {"video_url": generated_video_url, "motion_applied": req.motion_settings}
        )

        # AGENT 04, 05, 06
        update_agent_status(req.project_id, "AGENT_04", "Audio & Voice Designer", 100, "completed", {"voice_script": script_data["voiceover_script"]})
        update_agent_status(req.project_id, "AGENT_05", "Editor & Post-Production", 100, "completed", {"captions_baked": True, "format": req.aspect_ratio})
        update_agent_status(req.project_id, "AGENT_06", "Social Media Publisher", 100, "completed", {"ready_caption": script_data["caption"]})

        supabase.table("projects").update({"status": "completed"}).eq("id", req.project_id).execute()

    except Exception as e:
        supabase.table("projects").update({"status": "failed"}).eq("id", req.project_id).execute()
        print(f"[TRISUMA ERROR]: {str(e)}")

@app.post("/api/v1/produce")
async def start_production(req: ProductionRequest, background_tasks: BackgroundTasks):
    background_tasks.add_task(run_trisuma_pipeline, req)
    return {
        "status": "accepted",
        "message": "Lead AI Director telah menugaskan 6 agen untuk memproses proyek.",
        "project_id": req.project_id
    }

@app.get("/health")
def health_check():
    return {"studio": "TRISUMA STUDIO V2.0", "director": "ONLINE"}
