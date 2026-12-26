FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PORT=8000
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY Agent.py Agent_API.py Router.py wrapper.py main.py auth.py finance_context.py ./
COPY Config ./Config
COPY Workers ./Workers
RUN useradd -r -u 10001 app && chown -R app /app
USER app
EXPOSE 8000
# Keys come from the environment (GROQ_API_KEY, GEMINI_API_KEYS); never bake them in.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD python -c "import os,urllib.request;urllib.request.urlopen('http://127.0.0.1:'+os.environ['PORT']+'/health')"
CMD ["sh", "-c", "exec uvicorn Agent_API:app --host 0.0.0.0 --port ${PORT}"]
