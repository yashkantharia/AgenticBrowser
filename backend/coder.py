import ollama
import asyncio

class CoderAgent:
    def __init__(self, model_name="qwen2.5-coder:7b"):
        self.model = model_name
        self.fallback_model = "llama3:latest"
        self.client = ollama.AsyncClient()

    async def generate_with_fallback(self, prompt, **kwargs):
        try:
            return await self.client.generate(model=self.model, prompt=prompt, **kwargs)
        except Exception as e:
            print(f"Model {self.model} failed: {e}. Falling back to {self.fallback_model}")
            return await self.client.generate(model=self.fallback_model, prompt=prompt, **kwargs)

    async def enhance_prompt(self, user_prompt: str):
        print(f"Enhancing prompt: {user_prompt}")
        system_prompt = """
        You are a Senior Product Manager and UX Architect.
        Your goal is to convert a simple user idea into a comprehensive Feature Specification for a Single-Page React Application.
        
        Directives:
        1. Expansion: If the user says "todo list", you expand it to "Modern Dark-Themed Todo App with categories, priority tags, and progress visualization."
        2. UI/UX: Specify "Zinc/Neutral-900 backgrounds", "Glassmorphism cards", "Lucide icons", "Subtle gradients".
        3. Features: mandatory mock data (never empty states), interactive buttons (hover/active states), responsiveness.
        4. Constrains: All code must be in ONE file. NO external libraries besides 'lucide-react' and standard React hooks.
        
        Output a detailed paragraph describing the app's look, feel, and functionality.
        """
        
        try:
            # Non-streaming call for the prompt enhancement
            response = await self.generate_with_fallback(prompt=f"System: {system_prompt}\nUser: {user_prompt}", stream=False)
            enhanced = response['response']
            print(f"Enhanced Request: {enhanced}")
            return enhanced
        except Exception as e:
            print(f"Prompt Enhancement Failed: {e}")
            return user_prompt

    async def generate_code_stream(self, prompt: str):
        # Step 1: Enhance the prompt
        enhanced_prompt = await self.enhance_prompt(prompt)
        
        print(f"Generating code for: {enhanced_prompt}")
        
        system_prompt = """
        You are a Principal Software Engineer specializing in React and Tailwind CSS.
        Generate a COMPLETE, PRODUCTION-READY, SINGLE-FILE React component.
        
        Strict Guidelines:
        1. **Frameworks**: React (Functional Components, Hooks), Tailwind CSS (Utility-first).
        2. **Icons**: Use 'lucide-react' imports (e.g., `import { Home, Settings } from 'lucide-react';`).
        3. **Styling**: 
           - Use `bg-zinc-950` or `bg-zinc-900` for backgrounds. 
           - Use `text-zinc-100` for primary text.
           - Use `border-white/10` for subtle borders.
           - Create a "Premium" feel with adequate padding and rounded corners (`rounded-2xl`, `rounded-3xl`).
        4. **Robustness**: 
           - Handle ALL states (loading, empty, populated). 
           - Include MOCK DATA in the component so it is useful immediately. 
           - NO `props` requirements for the root component. It must be standalone.
        5. **Output Format**: 
           - Return ONLY the code block enclosed in ```tsx and ```.
           - NO explanations, NO conversational filler.
        """
        
        full_prompt = f"System: {system_prompt}\nDesign Spec: {enhanced_prompt}"
        
        try:
            # Check if generate returns a coroutine (some versions of ollama-python do)
            response = await self.generate_with_fallback(prompt=full_prompt, stream=True)
            
            # If it's an async generator, iterate
            if hasattr(response, '__aiter__'):
                async for chunk in response:
                    if 'response' in chunk:
                        yield chunk['response']
        except Exception as e:
            print(f"Coder Error: {e}")
            yield f"Error generating code: {str(e)}"
