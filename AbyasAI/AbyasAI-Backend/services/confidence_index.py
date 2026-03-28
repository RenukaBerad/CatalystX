class ConfidenceIndex:
    @staticmethod
    def calculate(accuracy: float, time_efficiency: float, change_penalty: float) -> int:
        # CI = 0.50 * accuracy + 0.30 * time_efficiency + 0.20 * (1 - change_penalty)
        score = (0.50 * accuracy) + (0.30 * time_efficiency) + (0.20 * (1 - change_penalty))
        return int(score * 100)
