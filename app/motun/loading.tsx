import PageLoading from "@/components/motun/page-loading";

// Bölümler arası geçişte (ana sayfa ↔ planlar ↔ takvim ↔ pano vb.) Next'in
// otomatik oluşturduğu Suspense sınırı bu dosyayı gösterir; üstbar/topbar
// (layout.tsx içinde) yerinde kalır, sadece içerik alanı bununla değişir.
export default function MotunLoading() {
  return <PageLoading />;
}
