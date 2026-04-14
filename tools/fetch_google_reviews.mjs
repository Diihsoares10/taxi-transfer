import fs from 'node:fs/promises';
import path from 'node:path';

const apiKey = process.env.GOOGLE_PLACES_API_KEY;
if (!apiKey) {
  process.stderr.write('Missing GOOGLE_PLACES_API_KEY environment variable.\n');
  process.exit(1);
}

const query = process.argv.slice(2).join(' ').trim() || '71 Táxi  - Credenciado do Aeroporto de Salvador, Salvador BA';
const language = process.env.GOOGLE_PLACES_LANGUAGE || 'pt-BR';

const params = new URLSearchParams({
  input: query,
  inputtype: 'textquery',
  fields: 'place_id,name,formatted_address',
  language,
  key: apiKey
});

const findUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?${params.toString()}`;
const findRes = await fetch(findUrl);
if (!findRes.ok) {
  process.stderr.write(`FindPlace request failed: ${findRes.status}\n`);
  process.exit(1);
}
const findJson = await findRes.json();
const candidate = Array.isArray(findJson.candidates) ? findJson.candidates[0] : null;
if (!candidate || !candidate.place_id) {
  process.stderr.write('No place_id found for the given query.\n');
  process.exit(1);
}

const detailsParams = new URLSearchParams({
  place_id: candidate.place_id,
  fields: 'name,url,rating,user_ratings_total,reviews',
  reviews_sort: 'newest',
  language,
  key: apiKey
});

const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?${detailsParams.toString()}`;
const detailsRes = await fetch(detailsUrl);
if (!detailsRes.ok) {
  process.stderr.write(`PlaceDetails request failed: ${detailsRes.status}\n`);
  process.exit(1);
}
const detailsJson = await detailsRes.json();
const result = detailsJson && detailsJson.result ? detailsJson.result : null;
if (!result) {
  process.stderr.write('PlaceDetails returned no result.\n');
  process.exit(1);
}

const output = {
  placeName: result.name || candidate.name || query,
  placeUrl: result.url || '',
  rating: Number(result.rating || 0),
  totalReviews: Number(result.user_ratings_total || 0),
  reviews: Array.isArray(result.reviews) ? result.reviews : []
};

const outPath = path.join(process.cwd(), 'reviews.json');
await fs.writeFile(outPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
process.stdout.write(`Wrote ${output.reviews.length} reviews to ${outPath}\n`);
