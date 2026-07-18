import Link from "next/link";

export default function AccountUnavailablePage() {
  return (
    <div className="shell empty-state">
      <p className="eyebrow">계정 확인</p>
      <h1>현재 이 계정을 사용할 수 없습니다.</h1>
      <p>보호 또는 삭제 요청 상태를 확인하려면 운영자에게 문의해주세요.</p>
      <Link className="button button-secondary" href="/">
        홈으로 돌아가기
      </Link>
    </div>
  );
}
