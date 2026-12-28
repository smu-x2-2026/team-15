import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "OnePass Check | 내 여행 일정",
  description: "따로 예약한 항공편을 한 곳에서 보고, 구간별 체크인 시간과 수하물 규정을 확인하세요.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
