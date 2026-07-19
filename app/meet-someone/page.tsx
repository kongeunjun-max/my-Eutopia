import type { Metadata } from "next";
import { MeetSomeoneClient } from "../_components/MeetSomeoneClient";

export const metadata: Metadata = { title: "한 사람 만나기" };

export default function MeetSomeonePage() {
  return (
    <div className="shell meet-page">
      <div className="meet-copy">
        <p className="eyebrow">한 번에 한 사람</p>
        <h1>서로 다른 삶을 천천히 만납니다.</h1>
        <p className="lead">
          조회 수, 반응 수, 유명함을 기준으로 고르지 않습니다. 공개와 발견에
          동의한 모든 사람에게 같은 기회를 주는 단순한 무작위 선택입니다.
        </p>
        <aside className="notice">
          <strong>빠르게 넘기는 화면이 아닙니다.</strong>
          <p>
            한 사람의 기록을 읽은 뒤 다음 만남으로 가기 전에 잠시 여백을
            두어보세요.
          </p>
        </aside>
      </div>
      <MeetSomeoneClient />
    </div>
  );
}
