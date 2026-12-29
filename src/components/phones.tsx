import { catalog, loadAnswers } from "@/lib/genrank/load";
import { shortRegion } from "@/lib/labels";
import { byVendor, phonesOf } from "@/lib/phones";
import { Paper } from "./paper";
import { PhoneRow } from "./phone-list";
import { StateNotice } from "./state-notice";

const mapReady = () => !!process.env.KAKAO_REST_API_KEY;

/** 지역 페이지: 이 지역 질문에서 AI가 번호까지 알려 준 업체 */
export async function RegionPhones({ category, region }: { category: string; region: string }) {
  const { phones } = await loadAnswers(category);
  const vendors = byVendor(phones.filter((p) => p.region === region));
  const agreed = vendors.filter((v) => v.phones[0].models.length >= 2).length;
  const place = shortRegion(catalog.regions[region]);
  return (
    <section id="phones" className="mt-8 scroll-mt-4">
      <h2 className="font-serif text-xl font-extrabold">AI가 알려 준 전화번호, 걸어도 될까</h2>
      {vendors.length === 0 ? <div className="mt-2"><StateNotice state="noPhones" /></div> : <>
      <p className="mb-2 mt-1 leading-7">{place} 답변에 번호가 나온 업체는 {vendors.length}곳입니다. {agreed > 0 ? `그중 서로 다른 AI가 같은 번호를 말한 곳은 ${agreed}곳입니다.` : "서로 다른 AI가 같은 번호를 말한 곳은 하나도 없습니다."}</p>
      <Paper><ul>{vendors.map((v) => <PhoneRow key={v.id} vendor={v} category={category} region={region} regionLabel={place} map={mapReady()} />)}</ul></Paper></>}
    </section>
  );
}

/** 업체 페이지: 이 업체의 번호 */
export async function VendorPhones({ category, region, vendor }: { category: string; region: string; vendor: { id: string; name: string } }) {
  const lines = (await loadAnswers(category)).phones;
  const phones = phonesOf(lines, vendor);
  const id = byVendor(lines).find((v) => v.phones[0].phone === phones[0]?.phone)?.id ?? vendor.id;
  return (
    <section className="mx-auto mt-6 max-w-xl">
      <h2 className="mb-2 font-serif text-xl font-extrabold">AI가 알려 준 전화번호</h2>
      {phones.length === 0 ? <StateNotice state="noPhones" /> : <Paper><ul><PhoneRow vendor={{ id, name: vendor.name, phones }} category={category} region={region} regionLabel={shortRegion(catalog.regions[region])} map={mapReady()} /></ul></Paper>}
    </section>
  );
}
