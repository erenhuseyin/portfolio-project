import PageLoading from "@/components/motun/page-loading";

// Pano içi gezinmede (klasör ↔ klasör, not/görev açma vb.) bu dosya
// `boards/[id]/layout.tsx`'in çocuklarını sarar — klasör kenar çubuğu (sidebar)
// yerinde ve tıklanabilir kalır, sadece sağdaki içerik alanı bununla değişir.
export default function BoardLoading() {
  return <PageLoading />;
}
