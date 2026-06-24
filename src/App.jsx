import { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import "./App.css";

function App() {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef(null);
  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);
  const delayRef = useRef(null);
  const gainRef = useRef(null);
  const [delayAmount, setDelayAmount] = useState(0.2);
  const [effectVolume, setEffectVolume] = useState(0.7);

  const [gesture, setGesture] = useState("No hand detected");
  const [effectOn, setEffectOn] = useState(false);

  const detectGesture = (landmarks) => {
    const tips = [8, 12, 16, 20];
    const pips = [6, 10, 14, 18];

    let openFingers = 0;

    for (let i = 0; i < tips.length; i++) {
      if (landmarks[tips[i]].y < landmarks[pips[i]].y) {
        openFingers++;
      }
    }

    if (openFingers >= 3) {
      setGesture("Open Hand ✋");
      setEffectOn(true);
    } else {
      setGesture("Fist ✊");
      setEffectOn(false);
    }
  };

  const startHandTracking = () => {
    const video = webcamRef.current?.video;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const hands = new window.Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results) => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (results.multiHandLandmarks?.length > 0) {
        detectGesture(results.multiHandLandmarks[0]);

        results.multiHandLandmarks[0].forEach((point) => {
          ctx.beginPath();
          ctx.arc(
            point.x * canvas.width,
            point.y * canvas.height,
            5,
            0,
            2 * Math.PI
          );
          ctx.fillStyle = "#facc15";
          ctx.fill();
        });
      } else {
        setGesture("No hand detected");
        setEffectOn(false);
      }
    });

    cameraRef.current = new window.Camera(video, {
      onFrame: async () => {
        await hands.send({ image: video });
      },
      width: 700,
      height: 500,
    });

    cameraRef.current.start();
  };

  useEffect(() => {
    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
  if (!gainRef.current) return;

  if (effectOn) {
    gainRef.current.gain.value = 0.7;
  } else {
    gainRef.current.gain.value = 0;
  }
}, [effectOn]);

useEffect(() => {
  if (delayRef.current) {
    delayRef.current.delayTime.value = delayAmount;
  }
}, [delayAmount]);

useEffect(() => {
  if (!gainRef.current) return;

  gainRef.current.gain.value =
    effectOn ? effectVolume : 0;
}, [effectOn, effectVolume]);

  const startMicrophone = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);

    const delay = audioContext.createDelay();
    delay.delayTime.value = delayAmount;

    const gain = audioContext.createGain();
    gain.gain.value = 0;

    source.connect(delay);
    delay.connect(gain);
    gain.connect(audioContext.destination);

    audioContextRef.current = audioContext;
    sourceRef.current = source;
    delayRef.current = delay;
    gainRef.current = gain;

    alert("Microphone started 🎤");
  } catch (error) {
    console.error(error);
    alert("Microphone permission denied");
  }
};

  return (
    <div className="app">
      <h1>Gesture Voice Harmony App 🎤✋</h1>

      <div className="camera-box">
        <Webcam
          ref={webcamRef}
          audio={false}
          mirrored={true}
          className="webcam"
          onUserMedia={startHandTracking}
        />
        <canvas ref={canvasRef} className="canvas" />
      </div>

      <button onClick={startMicrophone}>
        Start Microphone 🎤
      </button>

      <div className="controls">

  <h3>Audio Controls</h3>

  <label>
    Delay Time: {delayAmount.toFixed(2)}s
  </label>

  <input
    type="range"
    min="0"
    max="1"
    step="0.01"
    value={delayAmount}
    onChange={(e) =>
      setDelayAmount(Number(e.target.value))
    }
  />

  <label>
    Effect Volume: {effectVolume.toFixed(2)}
  </label>

  <input
    type="range"
    min="0"
    max="1"
    step="0.01"
    value={effectVolume}
    onChange={(e) =>
      setEffectVolume(Number(e.target.value))
    }
  />
</div>

      <div className="status-card">
        <h2>{gesture}</h2>
        <p>Effect: {effectOn ? "ON 🎶" : "OFF 🎤"}</p>
      </div>
    </div>
  );
}

export default App;