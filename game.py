import random

def main():
    gold = 100
    soldiers = 10
    food = 50
    turn = 1

    events = [
        ("가뭄이 발생했습니다! 식량 -20", {"food": -20}),
        ("풍년입니다! 식량 +30", {"food": 30}),
        ("도적떼가 나타났습니다! 금 -15", {"gold": -15}),
        ("상인이 방문했습니다! 금 +20", {"gold": 20}),
        ("전염병 발생! 병사 -3", {"soldiers": -3}),
        ("용병이 합류했습니다! 병사 +5", {"soldiers": 5}),
        ("적국의 침략! 병사 -5, 식량 -10", {"soldiers": -5, "food": -10}),
        ("평화로운 시기입니다. 아무 일도 일어나지 않았습니다.", {}),
        ("금광이 발견되었습니다! 금 +30", {"gold": 30}),
        ("메뚜기떼 습격! 식량 -15", {"food": -15}),
    ]

    print("=" * 50)
    print("       왕국 경영 게임에 오신 것을 환영합니다!")
    print("=" * 50)
    print("당신은 작은 왕국의 왕입니다.")
    print("자원을 관리하여 왕국을 번영시키세요!\n")

    while True:
        print(f"\n{'=' * 50}")
        print(f"  [턴 {turn}]")
        print(f"  금: {gold}  |  병사: {soldiers}  |  식량: {food}")
        print(f"{'=' * 50}")
        print("  행동을 선택하세요:")
        print("  1. 세금 징수  (금 +20~40)")
        print("  2. 군대 훈련  (금 -10, 병사 +3~6)")
        print("  3. 식량 생산  (식량 +15~30)")
        print("  4. 외교       (금 -5, 랜덤 보상)")
        print(f"{'=' * 50}")

        choice = input("  선택 (1-4): ").strip()

        if choice == "1":
            gain = random.randint(20, 40)
            gold += gain
            print(f"\n  >> 세금을 징수하여 금 +{gain}을 얻었습니다.")

        elif choice == "2":
            if gold < 10:
                print("\n  >> 금이 부족합니다! (필요: 10)")
                continue
            gold -= 10
            recruit = random.randint(3, 6)
            soldiers += recruit
            print(f"\n  >> 군대를 훈련하여 병사 +{recruit}명을 얻었습니다. (금 -10)")

        elif choice == "3":
            gain = random.randint(15, 30)
            food += gain
            print(f"\n  >> 식량을 생산하여 식량 +{gain}을 얻었습니다.")

        elif choice == "4":
            if gold < 5:
                print("\n  >> 금이 부족합니다! (필요: 5)")
                continue
            gold -= 5
            reward_type = random.choice(["gold", "soldiers", "food"])
            amount = random.randint(10, 25)
            if reward_type == "gold":
                gold += amount
                print(f"\n  >> 외교 성공! 금 +{amount}을 얻었습니다. (금 -5)")
            elif reward_type == "soldiers":
                soldiers += amount
                print(f"\n  >> 외교 성공! 동맹군 병사 +{amount}명이 합류했습니다. (금 -5)")
            else:
                food += amount
                print(f"\n  >> 외교 성공! 식량 지원 +{amount}을 받았습니다. (금 -5)")

        else:
            print("\n  >> 잘못된 입력입니다. 1~4 중에서 선택하세요.")
            continue

        # 식량 소비
        food -= soldiers
        print(f"  >> 병사 {soldiers}명이 식량 {soldiers}을 소비했습니다.")

        # 랜덤 이벤트
        if random.random() < 0.6:
            event_text, effects = random.choice(events)
            print(f"\n  [이벤트] {event_text}")
            gold += effects.get("gold", 0)
            soldiers += effects.get("soldiers", 0)
            food += effects.get("food", 0)

        # 보정
        if gold < 0:
            gold = 0
        if soldiers < 0:
            soldiers = 0

        # 게임 오버 체크
        if food <= 0:
            print(f"\n{'=' * 50}")
            print("  식량이 바닥났습니다... 왕국이 멸망했습니다.")
            print(f"  최종 기록: {turn}턴 생존")
            print(f"{'=' * 50}")
            break

        turn += 1

    print("\n게임을 플레이해 주셔서 감사합니다!")


if __name__ == "__main__":
    main()
