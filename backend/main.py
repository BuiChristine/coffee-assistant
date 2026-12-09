import os
import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types

app = FastAPI()

# Allow the Next.js frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini client (reads GEMINI_API_KEY from environment)
client = genai.Client()

def find_coffee_shops(location: str) -> list[dict]:
    """Finds real coffee shops near a given city or neighborhood using OpenStreetMap."""
    # 1. Geocode the location string into latitude/longitude
    geo_res = requests.get(
        "https://openstreetmap.org",
        params={"q": location, "format": "json", "limit": 1},
        headers={"User-Agent": "CoffeeAssistantApp/1.0"}
    ).json()

    if not geo_res:
        return [{"error": f"Could not find coordinates for {location}"}]

    lat, lon = geo_res[0]["lat"], geo_res[0]["lon"]

    # 2. Query Overpass API for cafes within 2000 meters
    overpass_query = f"""
    [out:json];
    node["amenity"="cafe"](around:2000,{lat},{lon});
    out 8;
    """
    places_res = requests.post(
        "https://overpass-api.de",
        data={"data": overpass_query}
    ).json()

    shops = []
    for element in places_res.get("elements", []):
        tags = element.get("tags", {})
        if "name" in tags:
            shops.append({
                "name": tags.get("name"),
                "street": tags.get("addr:street", "Address not listed"),
                "cuisine": tags.get("cuisine", "coffee/cafe"),
                "wifi": tags.get("internet_access", "unknown")
            })

    return shops if shops else [{"message": "No cafes found nearby."}]

class ChatRequest(BaseModel):
    message: str

@app.post("/chat")
def chat_endpoint(req: ChatRequest):
    chat = client.chats.create(
        model="gemini-3.5-flash-lite",
        config=types.GenerateContentConfig(
            system_instruction=(
                "You are a helpful local coffee shop assistant. "
                "Always use the find_coffee_shops tool when a user asks for coffee recommendations in a location. "
                "Summarize the results clearly with bullet points."
            ),
            tools=[find_coffee_shops],
        ),
    )
    response = chat.send_message(req.message)
    return {"reply": response.text}
