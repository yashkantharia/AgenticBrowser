import ollama
import logging

class ModelManager:
    def __init__(self):
        self.current_model = None
        self.logger = logging.getLogger("ModelManager")

    def load_model(self, model_name: str):
        """Loads a model into memory."""
        if self.current_model == model_name:
            return
        
        self.logger.info(f"Loading model: {model_name}")
        # In Ollama, pulling or generating triggers load. 
        # We can run a dummy generation or just set it as active for subsequent calls.
        # To strictly 'swap', we might want to unload others, but Ollama handles LRU.
        # For strict memory management (creating space for Vision vs Coding):
        try:
             # Trigger load (and potential download)
            ollama.chat(model=model_name, messages=[]) 
            self.current_model = model_name
        except Exception as e:
            self.logger.error(f"Failed to load model {model_name}: {e}")
            raise

    def unload_model(self, model_name: str):
        """Explicitly unloads a model to free VRAM."""
        # Ollama API supports keep_alive parameter in requests.
        # To force unload, we can send a request with keep_alive=0
        try:
            ollama.generate(model=model_name, prompt="", keep_alive=0)
            self.current_model = None
            self.logger.info(f"Unloaded model: {model_name}")
        except Exception as e:
            self.logger.error(f"Failed to unload model {model_name}: {e}")

    def switch_mode(self, mode: str):
        """Switches between 'vision' and 'coding' modes."""
        if mode == "vision":
            # self.unload_model("deepseek-coder:6.7b") # Example
            self.load_model("qwen2.5-vl")
        elif mode == "coding":
            # self.unload_model("qwen2.5-vl")
            self.load_model("deepseek-coder:6.7b")
        else:
            self.logger.warning(f"Unknown mode: {mode}")
