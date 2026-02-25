import express from "express";
const app = express();

function headers() {
  return { "accept": "application/json", "user-agent": "pokwa-badge-thing/1.0" };
}

async function getUserId(username) {
  const res = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { ...headers(), "content-type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: false })
  });
  if (!res.ok) throw new Error("users api " + res.status);
  const j = await res.json();
  return j.data?.[0]?.id ?? null;
}

async function getAwardedDate(userId, badgeId) {
  let res = await fetch(`https://badges.roblox.com/v1/users/${userId}/badges/${badgeId}/awarded-date`, { headers: headers() });
  if (res.ok) {
    const j = await res.json();
    if (j?.awardedDate) return j.awardedDate;
  }
  res = await fetch(`https://badges.roblox.com/v1/users/${userId}/badges/awarded-dates?badgeIds=${badgeId}`, { headers: headers() });
  if (res.ok) {
    const j = await res.json();
    return j?.data?.[0]?.awardedDate ?? null;
  }
  return null;
}

app.get("/", (req, res) => res.send("ok"));

app.get("/badge-awarded", async (req, res) => {
  try {
    const username = (req.query.username || "").toString().trim();
    const badgeId = Number(req.query.badgeId);
    if (!username) return res.status(400).json({ error: "missing username" });
    if (!Number.isFinite(badgeId)) return res.status(400).json({ error: "bad badgeId" });

    const userId = await getUserId(username);
    if (!userId) return res.status(404).json({ error: "username not found" });

    const awardedDate = await getAwardedDate(userId, badgeId);
    if (!awardedDate) return res.status(404).json({ error: "not owned OR no date returned", userId });

    res.json({ username, userId, badgeId, awardedDate });
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("running on", PORT));