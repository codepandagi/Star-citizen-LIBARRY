import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(new URL('./sources/hercules-profile-mapping.json',import.meta.url),'utf8'));
export function withShipProfile(ship,slug){const raw=data.ships[slug];if(ship.raw?.ports?.length||!raw)return ship;return {...ship,raw:structuredClone(raw),game_version:raw.version,source_updated:raw.updated_at,dataset_date:data.snapshot_date,performance_source_url:raw.web_url};}
