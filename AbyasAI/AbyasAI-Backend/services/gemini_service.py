import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))

model = genai.GenerativeModel('gemini-1.5-flash')

class GeminiService:
    @staticmethod
    async def generate_mcqs(topic: str, difficulty: str = 'Medium', count: int = 1):
        prompt = f'Generate {count} MCQs on {topic} for {difficulty} level. Format: JSON list of objects with text, options, answer_index, ideal_time.'
        response = await model.generate_content_async(prompt)
        return response.text

    @staticmethod
    async def analyze_mistake(question: str, user_answer: str, correct_answer: str):
        prompt = f'Explain why the student got this WRONG: \'{question}\' where they chose \'{user_answer}\' instead of \'{correct_answer}\'. Classify as Conceptual, Calculation, Guessing, or Careless.'
        response = await model.generate_content_async(prompt)
        return response.text
