from flask import Flask, jsonify, request, Response, stream_with_context
from flask_cors import CORS
import os
import asyncio
import json
from surfer import SurferAgent
import threading

import logging

# Filter out /surfer/state logs
class StateFilter(logging.Filter):
    def filter(self, record):
        return "/surfer/state" not in record.getMessage()

log = logging.getLogger('werkzeug')
log.addFilter(StateFilter())

app = Flask(__name__)
CORS(app)

CONFIG_FILE = os.path.join(os.path.dirname(__file__), 'config.json')

def load_config():
    defaults = {"agents": {"coder": "qwen2.5-coder:7b", "surfer": "llava"}}
    if not os.path.exists(CONFIG_FILE):
        return defaults
    try:
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    except:
        return defaults

def save_config(config):
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=4)

@app.route('/system/config', methods=['GET'])
def get_config():
    return jsonify(load_config())

@app.route('/system/config', methods=['POST'])
def update_config():
    data = request.json
    save_config(data)
    return jsonify({"message": "Config saved"})

# State storage (simplified for single user local app)
latest_state = {
    "logs": [],
    "image": None,
    "is_active": False,
    "result": None
}

def update_state(type, data):
    if type == "log":
        latest_state["logs"].append(data)
    elif type == "image":
        latest_state["image"] = data
    elif type == "result":
        latest_state["result"] = data

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "Vibe Browser Backend is running"})

@app.route('/surfer', methods=['POST'])
def run_surfer():
    data = request.json
    task = data.get('task')
    
    if not task:
        return jsonify({"error": "No task provided"}), 400

    latest_state["logs"] = []
    latest_state["image"] = None
    latest_state["result"] = None
    latest_state["is_active"] = True

    def run_async_task():
        # Create a new event loop for this thread
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        config = load_config()
        model_name = config['agents'].get('surfer', 'llava')
        agent = SurferAgent(model_name=model_name)
        try:
            loop.run_until_complete(agent.start_task(task, callback=update_state))
        finally:
            latest_state["is_active"] = False
            loop.close()

    # Run agent in background thread
    thread = threading.Thread(target=run_async_task)
    thread.start()
    
    return jsonify({"message": "Surfer started", "status": "running"})

from coder import CoderAgent

@app.route('/surfer/state', methods=['GET'])
def get_surfer_state():
    return jsonify(latest_state)

@app.route('/vibe/generate', methods=['POST'])
def generate_vibe():
    data = request.json
    prompt = data.get('prompt')
    
    if not prompt:
        return jsonify({"error": "No prompt provided"}), 400

    def generate_stream():
        full_response = ""
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        config = load_config()
        model_name = config['agents'].get('coder', 'qwen2.5-coder:7b')
        agent = CoderAgent(model_name=model_name)
        
        # Generator for async stream
        async def async_generator():
            async for chunk in agent.generate_code_stream(prompt):
                yield chunk

        # Run async generator in sync wrapper
        iter_gen = async_generator().__aiter__()
        
        try:
            while True:
                try:
                    chunk = loop.run_until_complete(iter_gen.__anext__())
                    full_response += chunk
                    yield chunk
                except StopAsyncIteration:
                    break
        finally:
            loop.close()
            
            # Post-processing after stream ends
            # Extract code - robust extraction logic
            import re
            code_content = full_response.strip()
            
            # Try multiple extraction methods
            extracted = False
            
            # Method 1: Regex with flexible whitespace
            code_block_pattern = r'```(?:tsx|typescript|ts|jsx|javascript|js)?\s*(.*?)```'
            matches = re.findall(code_block_pattern, code_content, re.DOTALL | re.IGNORECASE)
            
            if matches and len(matches) > 0:
                code_content = matches[0].strip()
                extracted = True
                print(f"Extracted code using regex pattern. Length: {len(code_content)}")
            
            # Method 2: Simple string splitting
            if not extracted and '```' in code_content:
                # Find first occurrence of ```
                first_fence = code_content.find('```')
                if first_fence != -1:
                    # Skip past the fence and optional language identifier
                    start_pos = first_fence + 3
                    # Skip language identifier (tsx, typescript, etc.)
                    while start_pos < len(code_content) and code_content[start_pos].isalpha():
                        start_pos += 1
                    # Skip whitespace after language identifier
                    while start_pos < len(code_content) and code_content[start_pos] in [' ', '\n', '\r', '\t']:
                        start_pos += 1
                    
                    # Find closing fence
                    end_fence = code_content.find('```', start_pos)
                    if end_fence != -1:
                        code_content = code_content[start_pos:end_fence].strip()
                        extracted = True
                        print(f"Extracted code using string splitting. Length: {len(code_content)}")
            
            # Validation: ensure no code fences remain
            if code_content.startswith('```'):
                # Remove leading fence
                code_content = code_content[3:].strip()
                # Remove language identifier if present
                for lang in ['tsx', 'typescript', 'ts', 'jsx', 'javascript', 'js']:
                    if code_content.startswith(lang):
                        code_content = code_content[len(lang):].strip()
                        break
            
            if code_content.endswith('```'):
                # Remove trailing fence
                code_content = code_content[:-3].strip()
            
            print(f"Final code content length: {len(code_content)} chars")
            print(f"First 50 chars: {code_content[:50]}")
            print(f"Last 50 chars: {code_content[-50:]}")

            # Write to file
            try:
                output_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'generated', 'CurrentApp.tsx'))
                with open(output_path, 'w', encoding='utf-8') as f:
                    f.write(code_content)
                print(f"File written successfully to: {output_path}")
            except Exception as write_err:
                print(f"Failed to write file: {write_err}")

    from flask import Response
    return Response(generate_stream(), mimetype='text/plain')

@app.route('/vibe/save', methods=['POST'])
def save_vibe():
    data = request.json
    name = data.get('name', 'Untitled App')
    
    # Sanitize filename
    safe_name = "".join([c for c in name if c.isalnum() or c in (' ', '-', '_')]).strip().replace(' ', '')
    if not safe_name:
        safe_name = "UntitledApp"
        
    try:
        # Read CurrentApp.tsx
        current_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'generated', 'CurrentApp.tsx'))
        with open(current_path, 'r', encoding='utf-8') as f:
            content = f.read()
            
        # Update component name in content (simple string replace for the default export)
        # Assuming export default function Name() or const Name = ...
        # We won't parse AST, just save as is, but maybe user wants unique names.
        # Actually, if we save multiple files with "export default Calculator", it's fine for dynamic imports.
        
        # Write to saved directory
        saved_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'saved'))
        if not os.path.exists(saved_dir):
            os.makedirs(saved_dir)
            
        save_path = os.path.join(saved_dir, f"{safe_name}.tsx")
        with open(save_path, 'w', encoding='utf-8') as f:
            f.write(content)
            
        return jsonify({"message": "App saved successfully", "path": save_path})
    except Exception as e:
        print(f"Error saving app: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/vibe/update', methods=['POST'])
def update_vibe():
    data = request.json
    code = data.get('code', '')
    
    if not code:
        return jsonify({"error": "No code provided"}), 400
        
    try:
        current_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'generated', 'CurrentApp.tsx'))
        with open(current_path, 'w', encoding='utf-8') as f:
            f.write(code)
        return jsonify({"message": "App updated successfully"})
    except Exception as e:
        print(f"Error updating app: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/system/models', methods=['GET'])
def list_models():
    try:
        import ollama
        client = ollama.Client()
        response = client.list()
        
        # Convert models to serializable format
        models = []
        models_list = response.get('models', []) if isinstance(response, dict) else response.models if hasattr(response, 'models') else []
        
        for m in models_list:
            try:
                # Try to use model_dump if it's a Pydantic model
                if hasattr(m, 'model_dump'):
                    model_dict = m.model_dump()
                elif hasattr(m, 'dict'):
                    model_dict = m.dict()
                else:
                    # Manual extraction
                    model_dict = {
                        'model': getattr(m, 'model', getattr(m, 'name', 'unknown')),
                        'name': getattr(m, 'model', getattr(m, 'name', 'unknown')),
                        'size': getattr(m, 'size', 0),
                        'digest': getattr(m, 'digest', ''),
                        'modified_at': str(getattr(m, 'modified_at', '')),
                        'details': {
                            'family': getattr(getattr(m, 'details', None), 'family', 'Unknown') if hasattr(m, 'details') else 'Unknown',
                            'format': getattr(getattr(m, 'details', None), 'format', '') if hasattr(m, 'details') else '',
                        }
                    }
                models.append(model_dict)
            except Exception as model_error:
                print(f"Error processing individual model: {model_error}")
                import traceback
                traceback.print_exc()
                continue
        
        return jsonify({"models": models})
    except Exception as e:
        print(f"Error listing models: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e), "models": []}), 500

@app.route('/system/pull', methods=['POST'])
def pull_model():
    data = request.json
    model = data.get('model')
    if not model:
        return jsonify({"error": "No model name provided"}), 400
    
    def generate():
        try:
            import ollama
            client = ollama.Client()
            for progress in client.pull(model, stream=True):
                status = progress.get('status', '')
                yield f"{status}\n"
            yield "success"
        except Exception as e:
            yield f"Error: {str(e)}"

    return Response(stream_with_context(generate()), mimetype='text/plain')

@app.route('/system/delete', methods=['POST'])
def delete_model():
    data = request.json
    model = data.get('model')
    if not model:
        return jsonify({"error": "No model name provided"}), 400
    
    try:
        import ollama
        client = ollama.Client()
        client.delete(model)
        return jsonify({"message": "Deleted successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)
