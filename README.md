<!-- Running the project -->
<!-- Frontend -->
cd frontend
npm run dev

<!-- Backend -->
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app:app --reload --host 0.0.0.0 --port 8000

<!-- simulator -->
cd simulator
.\.venv\Scripts\Activate.ps1
python sim.py

<!-- After completion deactivate virtual environments of backend and simulator -->
deactivate