import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "app"))
try:
    import app.main
    print("BACKEND_LOAD_SUCCESS", flush=True)
except Exception as e:
    import traceback
    traceback.print_exc()
    sys.exit(1)

