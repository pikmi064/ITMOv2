def average_score(scores: list[float]) -> float:
    return sum(scores) / len(scores)


def display_score(score: float) -> str:
    return f"Score: {score:.1f}"
