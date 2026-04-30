import asyncio
import httpx

async def test():
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "http://localhost:8000/api/chat",
            json={
                "messages": [{"role": "user", "content": "Hello, how are you?"}],
                "session_id": "test_123",
                "language": "en"
            }
        )
        print(resp.status_code)
        print(resp.json())

if __name__ == "__main__":
    asyncio.run(test())
