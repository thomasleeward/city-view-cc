import { expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import give from "@/app/(site)/give/page";
import giving from "@/app/(site)/giving/page";

vi.mock("@/lib/proofadmin/sharing-server", () => ({ sharingMetadata: vi.fn() }));
vi.mock("@/lib/config", () => ({
  siteConfig: { external: { giving: "https://example.org/new-provider" } },
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

it.each([["/give", give], ["/giving", giving]] as const)(
  "%s goes directly to the configured giving provider",
  (_, page) => {
    vi.mocked(redirect).mockClear();
    page();
    expect(redirect).toHaveBeenCalledExactlyOnceWith("https://example.org/new-provider");
  },
);
