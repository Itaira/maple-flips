import { fetchMarket, categoryData, topPick, mesos } from "./core";
const app = document.getElementById("app")!;
fetchMarket().then(m => {
  const pick = topPick(categoryData(m, "cash").flips);
  app.textContent = pick ? `Top pick: ${pick.name} ${mesos(pick.buy)} → ${mesos(pick.list_price)}` : "No pick";
}).catch(e => (app.textContent = e.message));
