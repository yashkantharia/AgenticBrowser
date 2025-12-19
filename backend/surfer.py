import asyncio
import base64
import json
import os
import time
from playwright.async_api import async_playwright
import ollama

# We will use the SOM script we already created
SOM_SCRIPT_PATH = os.path.join(os.path.dirname(__file__), 'som.js')

class SurferAgent:
    def __init__(self, model_name="llava"):
        self.browser = None
        self.context = None
        self.page = None
        self.client = ollama.AsyncClient()
        self.model = model_name # Ensure this model is pulled: ollama pull llava

    async def start_task(self, task_description: str, callback=None):
        print(f"Starting task: {task_description}")
        if callback: callback("log", f"Starting task: {task_description}")
        
        async with async_playwright() as p:
            # Launch browser (headless for "embedded" feel)
            self.browser = await p.chromium.launch(
                headless=True,
                args=[
                    '--disable-blink-features=AutomationControlled',
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-infobars',
                    '--window-position=0,0',
                    '--ignore-certificate-errors',
                    '--disable-extensions',
                    '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                ]
            )
            self.context = await self.browser.new_context(
                viewport={'width': 1280, 'height': 800},
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                device_scale_factor=1,
            )
            self.page = await self.context.new_page()

            # Fix for navigator.webdriver property
            await self.page.add_init_script("""
                Object.defineProperty(navigator, 'webdriver', {
                    get: () => undefined
                });
            """)

            # Initial Navigation
            url = task_description if "http" in task_description else f"https://www.google.com/search?q={task_description.replace(' ', '+')}"
            try:
                await self.page.goto(url, wait_until='domcontentloaded') # Faster
                if callback: callback("log", f"Navigated to {url}")
            except Exception as e:
                if callback: callback("log", f"Navigation failed: {e}")
            
            # Loop for N steps
            for step in range(15):
                try:
                    print(f"Step {step + 1}")
                    if callback: callback("log", f"--- Step {step + 1} ---")
                    await asyncio.sleep(0.5) # Reduced wait time for speed

                    # 0. Clean Screenshot for User UI
                    try:
                        clean_bytes = await self.page.screenshot(type='jpeg', quality=50)
                        clean_b64 = base64.b64encode(clean_bytes).decode('utf-8')
                        if callback: callback("image", f"data:image/jpeg;base64,{clean_b64}")
                    except Exception as e:
                        if callback: callback("log", f"Clean screenshot failed: {e}")
                    
                    # 1. Inject SoM to label elements (Internal)
                    element_labels = []
                    try:
                        with open(SOM_SCRIPT_PATH, 'r') as f:
                            som_js = f.read()
                        # Now returns a list of ["1: 'Login'", "2: 'Search'"]
                        element_labels = await self.page.evaluate(som_js)
                        if callback: callback("log", f"Identified {len(element_labels)} elements.")
                    except Exception as e:
                        print(f"SoM injection failed: {e}")
                        if callback: callback("log", f"SoM error: {e}")
                    
                    # 2. Take Labeled Screenshot for Agent
                    try:
                        screenshot_bytes = await self.page.screenshot(type='jpeg', quality=50)
                        
                        # Resize for speed (reduce token count/processing time)
                        from io import BytesIO
                        from PIL import Image
                        
                        img = Image.open(BytesIO(screenshot_bytes))
                        img.thumbnail((800, 800)) # Resize max dimension to 800
                        
                        buffered = BytesIO()
                        img.save(buffered, format="JPEG", quality=50)
                        resized_bytes = buffered.getvalue()
                        
                    except Exception as e:
                        if callback: callback("log", f"Agent screenshot failed: {e}")
                        continue

                    # 3. Cleanup Visual Marks (so they don't interfere or look ugly if seen)
                    # We keep data-vibe-id attributes for execution
                    await self.page.evaluate("document.querySelectorAll('.vibe-browser-som-mark').forEach(el => el.remove())")
                    
                    # 4. Ask Vision Model
                    # Prioritize the first 50 labels to fit context window if needed
                    context_str = "\n".join(element_labels[:60])
                    
                    prompt = f"""
                    You are a smart web agent. User task: "{task_description}"
                    
                    Current URL: {self.page.url}
                    
                    I have overlaid numeric IDs on interactive elements. Here is the text content for some IDs:
                    {context_str}
                    
                    INSTRUCTIONS:
                    1. If the specific answer/information is visible in the text or screenshot, return "done" immediately with the ANSWER.
                    2. Do NOT click more links if the answer is already there.
                    3. If you need to search or click to find it, do so.
                    
                    Return ONLY a JSON object:
                    {{"action": "click", "id": 123}}
                    {{"action": "type", "id": 123, "text": "search term"}}
                    {{"action": "scroll", "direction": "down"}}
                    {{"action": "done", "result": "The stock price of NVDA is $123.45"}}
                    """
                    
                    print("Asking AI...")
                    if callback: callback("log", "Thinking...")
                    
                    try:
                        response = await self.client.generate(
                            model=self.model,
                            prompt=prompt,
                            images=[resized_bytes],
                            format="json",
                            stream=False
                        )
                    except Exception as e:
                        if "404" in str(e) or "not found" in str(e).lower():
                            msg = f"Model '{self.model}' is not installed yet. Please wait for the download to complete in your terminal."
                            print(msg)
                            if callback: callback("log", f"ERROR: {msg}")
                            break
                        else:
                            raise e
                    
                    response_text = response['response']

                    try:
                        cmd = json.loads(response_text)
                        if callback: callback("log", f"Action: {cmd.get('action')} {cmd.get('id', '')} {cmd.get('text', '')}")
                    except:
                        print(f"Failed to parse JSON: {response_text}")
                        if callback: callback("log", "Error: Failed to parse AI response.")
                        continue

                    if cmd.get('action') == 'done':
                        print("Task completed.")
                        if callback: 
                            callback("log", f"Done: {cmd.get('result')}")
                            callback("result", cmd.get('result'))
                        break
                    
                    # 4. Execute Action
                    await self.execute_action(cmd, callback)
                    
                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    if callback: callback("log", f"Critical Error in step: {e}")
                    break
            
            await self.browser.close()

    async def execute_action(self, cmd, callback=None):
        try:
            if cmd['action'] == 'click':
                selector = f'[data-vibe-id="{cmd["id"]}"]'
                # Check if exists
                if await self.page.is_visible(selector):
                    await self.page.hover(selector)
                    await asyncio.sleep(0.1)
                    await self.page.click(selector)
                else:
                    if callback: callback("log", f"Element {cmd['id']} not visible")
                
            elif cmd['action'] == 'type':
                selector = f'[data-vibe-id="{cmd["id"]}"]'
                await self.page.click(selector)
                await self.page.fill(selector, cmd['text'])
                await self.page.keyboard.press('Enter')
                
            elif cmd['action'] == 'scroll':
                await self.page.mouse.wheel(0, 500)
                
        except Exception as e:
            print(f"Action failed: {e}")
            if callback: callback("log", f"Action execution failed: {e}")

if __name__ == "__main__":
    # Test
    agent = SurferAgent()
    asyncio.run(agent.start_task("Search for 'DeepMind' on Google"))
