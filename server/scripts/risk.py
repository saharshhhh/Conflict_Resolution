import math

def sigmoid(x):
    return 1 / (1 + math.exp(-x))


class RiskEstimator:
    def __init__(self, alpha=0.1):
        """
        alpha: EMA smoothing factor
        """
        self.alpha = alpha
        self.baseline = None
        self.smoothed_risk = 0.0

    def _update_baseline(self, emotion):
        if self.baseline is None:
            self.baseline = {
                "energy_mean": emotion.get("energy_mean", 0.0),
                "pitch_var": emotion.get("pitch_var", 0.0),
            }
            return

        for key in self.baseline:
            current = emotion.get(key, self.baseline[key])
            self.baseline[key] = (
                (1 - self.alpha) * self.baseline[key]
                + self.alpha * current
            )

    def update_and_score(self, emotion):
        """
        Call this every perception cycle.
        Returns a smooth conflict risk score [0, 1].
        """

        # Safety guard
        if not emotion:
            return 0.0

        # Initialize / update baseline
        self._update_baseline(emotion)

        # Compute deltas
        energy_delta = emotion.get("energy_mean", 0.0) - self.baseline["energy_mean"]
        pitch_delta  = emotion.get("pitch_var", 0.0)   - self.baseline["pitch_var"]

        # Core risk
        risk = 0.0
        risk += 0.4 * sigmoid(energy_delta * 20)
        risk += 0.4 * sigmoid(pitch_delta / 10)
        risk += 0.2 * sigmoid(emotion.get("energy_var", 0.0) * 50)

        risk = min(risk, 1.0)

        # Temporal smoothing (prevents jitter)
        self.smoothed_risk = 0.7 * self.smoothed_risk + 0.3 * risk

        return self.smoothed_risk
