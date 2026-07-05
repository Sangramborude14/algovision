import React, { useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const TimelineControls: React.FC = () => {
  const {
    timelineSteps,
    currentStepIndex,
    isPlaying,
    playbackSpeed,
    returnValue,
    executionError,
    setCurrentStepIndex,
    setIsPlaying,
    setPlaybackSpeed,
    resetTimeline,
    stepForward,
    stepBackward
  } = useStore();

  const playTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-play steps loop
  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => {
        const nextIndex = currentStepIndex + 1;
        if (nextIndex < timelineSteps.length) {
          stepForward();
        } else {
          setIsPlaying(false);
        }
      }, playbackSpeed);
    } else if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
    }

    return () => {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current);
      }
    };
  }, [isPlaying, currentStepIndex, timelineSteps.length, playbackSpeed, stepForward, setIsPlaying]);

  const activeStep = timelineSteps[currentStepIndex] || null;
  const progressPercent = timelineSteps.length > 1
    ? (currentStepIndex / (timelineSteps.length - 1)) * 100
    : 0;

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    setCurrentStepIndex(idx);
  };

  return (
    <div className="glass-panel" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
      {/* Step Explanation Readout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px' }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-cyan)' }}>
          {timelineSteps.length > 0 ? `Step ${currentStepIndex + 1} of ${timelineSteps.length}` : 'No execution steps loaded'}
        </span>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'right', flexGrow: 1, marginLeft: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {activeStep ? activeStep.explanation : 'Write code and run execution to generate timeline'}
        </span>
      </div>

      {/* Scrub Slider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <input
          type="range"
          min={0}
          max={Math.max(0, timelineSteps.length - 1)}
          value={currentStepIndex}
          onChange={handleScrub}
          disabled={timelineSteps.length === 0}
          style={{
            flexGrow: 1,
            height: '6px',
            borderRadius: '3px',
            background: `linear-gradient(to right, var(--accent-cyan) 0%, var(--accent-cyan) ${progressPercent}%, var(--bg-tertiary) ${progressPercent}%, var(--bg-tertiary) 100%)`,
            cursor: 'pointer',
            appearance: 'none',
            outline: 'none'
          }}
        />
      </div>

      {/* Controls panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className="btn-secondary"
            style={{ padding: '6px 10px' }}
            onClick={resetTimeline}
            disabled={timelineSteps.length === 0}
            title="Reset"
          >
            <RotateCcw size={14} />
          </button>
          <button
            className="btn-secondary"
            style={{ padding: '6px 10px' }}
            onClick={stepBackward}
            disabled={timelineSteps.length === 0 || currentStepIndex === 0}
            title="Step Backward"
          >
            <SkipBack size={14} />
          </button>
          <button
            className="btn-primary"
            style={{ padding: '6px 14px' }}
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={timelineSteps.length === 0}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            className="btn-secondary"
            style={{ padding: '6px 10px' }}
            onClick={stepForward}
            disabled={timelineSteps.length === 0 || currentStepIndex === timelineSteps.length - 1}
            title="Step Forward"
          >
            <SkipForward size={14} />
          </button>
        </div>

        {/* Speed Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Speed:</span>
          <select
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            style={{
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--glass-border)',
              borderRadius: '4px',
              color: 'var(--text-primary)',
              padding: '2px 6px',
              fontSize: '12px',
              outline: 'none'
            }}
          >
            <option value={1000}>0.5x (Slow)</option>
            <option value={500}>1.0x (Normal)</option>
            <option value={250}>2.0x (Fast)</option>
            <option value={100}>5.0x (Rapid)</option>
          </select>
        </div>

        {/* Final outputs */}
        <div style={{ fontSize: '13px', display: 'flex', gap: '10px' }}>
          {executionError && (
            <span style={{ color: 'var(--accent-red)', fontWeight: 600 }}>
              Error: {executionError.substring(0, 30)}
            </span>
          )}
          {!executionError && returnValue !== undefined && returnValue !== null && (
            <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
              Return: {typeof returnValue === 'object' ? JSON.stringify(returnValue) : String(returnValue)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
export default TimelineControls;
