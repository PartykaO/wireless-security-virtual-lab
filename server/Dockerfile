FROM python:3.13-slim
WORKDIR /app
COPY server.py .
COPY site ./site
USER nobody
EXPOSE 8080
CMD ["python3", "server.py", "--host", "0.0.0.0"]
