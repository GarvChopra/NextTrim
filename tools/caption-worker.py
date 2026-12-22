"""Private stdio worker. The parent creates the input file and validates requests."""
import json
import os
import sys
import wave

import numpy as np
from faster_whisper import BatchedInferencePipeline, WhisperModel

model = WhisperModel(os.environ["NEXTTRIM_CT2_MODEL"], device="cpu", compute_type="int8",
                     cpu_threads=4, local_files_only=True)
for message in sys.stdin:
    try:
        request = json.loads(message)
        with wave.open(request["file"]) as audio:
            samples = np.frombuffer(audio.readframes(audio.getnframes()), dtype="<i2").astype("float32") / 32768
        language = request["language"]
        options = dict(language=None if language == "auto" else language,
                       vad_filter=True, word_timestamps=True, beam_size=1,
                       condition_on_previous_text=False)
        if os.environ.get("NEXTTRIM_CT2_SINGLE_PASS") == "1":
            processor = BatchedInferencePipeline(model=model)
            segments, info = processor.transcribe(samples, without_timestamps=True,
                                                  batch_size=1, **options)
        else:
            segments, info = model.transcribe(samples, **options)
        words, lines = [], []
        for segment in segments:
            lines.append({"text": segment.text, "timestamp": [segment.start, segment.end]})
            for word in segment.words or []:
                words.append({"text": word.word, "timestamp": [word.start, word.end],
                              "confidence": word.probability})
        result = {"words": words, "segments": lines, "language": info.language}
    except Exception:
        result = {"error": "Local transcription failed. Check the configured model and retry."}
    print(json.dumps(result), flush=True)
