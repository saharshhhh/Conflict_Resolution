def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


class RiskEstimator:
    def __init__(
        self,
        alpha=0.05,
        decay=0.03,
        spike_thresholds=None
    ):
        self.alpha = alpha
        self.decay = decay
        self.baseline = None
        self.smoothed_risk = 0.0

        self.thresholds = spike_thresholds or {
            "energy_mean": 0.15,
            "pitch_var":  0.15,
            "energy_var": 0.15,
        }

    def _initialize_baseline(self, emotion):
        """Hard init baseline once valid emotion arrives"""
        self.baseline = {
            k: emotion.get(k, 0.0)
            for k in self.thresholds
        }

    def _update_baseline(self, emotion, freeze=False):
        if freeze:
            return

        for key in self.baseline:
            current = emotion.get(key, self.baseline[key])
            self.baseline[key] = (
                (1 - self.alpha) * self.baseline[key]
                + self.alpha * current
            )

    def _compute_spike(self, value, base, threshold):
        delta = value - base
        if delta <= threshold:
            return 0.0
        return clamp((delta - threshold) / threshold)

    def update_and_score(self, emotion):
        """
        Safe for streaming audio.
        Returns conflict risk ∈ [0, 1]
        """

        # ─────────────────────────────
        # 1️⃣ No emotion → decay safely
        # ─────────────────────────────
        if not emotion or not isinstance(emotion, dict):
            self.smoothed_risk *= (1 - self.decay)
            return clamp(self.smoothed_risk)

        # ─────────────────────────────
        # 2️⃣ Initialize baseline ONCE
        # ─────────────────────────────
        if self.baseline is None:
            self._initialize_baseline(emotion)
            return 0.0   # no risk on first frame

        # ─────────────────────────────
        # 3️⃣ Compute spikes safely
        # ─────────────────────────────
        spikes = {}
        for k in self.thresholds:
            spikes[k] = self._compute_spike(
                emotion.get(k, 0.0),
                self.baseline.get(k, 0.0),
                self.thresholds[k]
            )

        raw_risk = (
            0.45 * spikes["energy_mean"] +
            0.35 * spikes["pitch_var"] +
            0.20 * spikes["energy_var"]
        )

        raw_risk = clamp(raw_risk)

        # ─────────────────────────────
        # 4️⃣ Update baseline only if calm
        # ─────────────────────────────
        self._update_baseline(
            emotion,
            freeze=raw_risk > 0.3
        )

        # ─────────────────────────────
        # 5️⃣ Rise fast, decay slow
        # ─────────────────────────────
        if raw_risk > self.smoothed_risk:
            self.smoothed_risk = (
                0.6 * self.smoothed_risk +
                0.4 * raw_risk
            )
        else:
            self.smoothed_risk *= (1 - self.decay)

        return clamp(self.smoothed_risk)
