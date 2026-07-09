import { writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { writeArchive } from '../src/container/archive.ts'

function gamesessionXml(): string {
  const L: string[] = []
  L.push('\uFEFF<?xml version="1.0" encoding="utf-8"?>')
  L.push(
    '<Gamesession savetime="1783373865" currentlocation="90" locationtype="Research" ismultiplayer="true" version="1.13.4.0" submarine="Orca2" mapseed="jKv205xw" campaignid="1" respawnmode="MidRound">',
  )
  L.push('  <MultiPlayerCampaign money="0" purchasedlostshuttles="false" cheatsenabled="false">')
  L.push(
    '    <campaignsettings PresetName="" StartItemSet="normal" StartingBalanceAmount="Medium" RadiationEnabled="False" MaxMissionCount="2" WorldHostility="Medium" ShowHuskWarning="True" PatdownProbability="Medium" CrewVitalityMultiplier="1" NonCrewVitalityMultiplier="1" OxygenMultiplier="1" FuelMultiplier="1" MissionRewardMultiplier="1" ExperienceRewardMultiplier="1" ShopPriceMultiplier="1" ShipyardPriceMultiplier="1" RepairFailMultiplier="1" />',
  )
  L.push('    <Wallet balance="2684" rewarddistribution="0" />')
  L.push('    <Metadata>')
  L.push('      <Data key="reputation.faction.coalition" value="57" type="System.Single" />')
  L.push('      <Data key="reputation.faction.separatists" value="-43" type="System.Single" />')
  L.push('      <Data key="reputation.faction.huskcult" value="5" type="System.Single" />')
  L.push('      <Data key="reputation.faction.clowns" value="-10" type="System.Single" />')
  L.push('      <Data key="coalitionspecialhire2_spawned" value="True" type="System.Boolean" />')
  L.push('      <Data key="upgrade.wallhealth" value="1" type="System.Int32" />')
  L.push('      <Data key="upgrade.mineralscanner" value="1" type="System.Int32" />')
  for (let i = 0; i < 20; i++) {
    L.push(`      <Data key="campaign.flag${i}" value="v${i}" type="System.String" />`)
  }
  L.push('    </Metadata>')
  L.push('    <bots hasbots="true">')
  L.push(
    '      <Character name="Dorthy Moses" speciesname="human" experiencepoints="3085" salary="2388" additionaltalentpoints="0" permanentlydead="False" IsOnReserveBench="False">',
  )
  L.push('        <job name="Security Officer" identifier="securityofficer">')
  L.push('          <skill identifier="weapons" level="54.30034" />')
  L.push('          <skill identifier="medical" level="31.8" />')
  L.push('          <skill identifier="helm" level="5.4" />')
  L.push('        </job>')
  L.push('        <Talents version="1.13.4.0"><Talent identifier="warstories" /></Talents>')
  L.push('        <health maxvitality="100"><Affliction identifier="organdamage" strength="14.6" /></health>')
  L.push('      </Character>')
  L.push('    </bots>')
  L.push('    <map version="1.13.4.0" currentlocation="90" startlocation="60" seed="jKv205xw" width="8000" height="2000">')
  for (let i = 0; i < 12; i++) {
    L.push(
      `      <location type="Outpost" name="Loc${i}" discovered="${i < 6 ? 'True' : 'False'}" reputation="0" position="${i * 100},0"><store identifier="merchant${i}" balance="5000" pricemodifier="0"><stock id="detonator" qty="5" /><stock id="weldingtool" qty="3" /></store></location>`,
    )
  }
  for (let i = 0; i < 178; i++) {
    const d = i < 4 ? '0' : ((i * 5.61) % 99.9).toFixed(1)
    L.push(`      <connection locations="${i},${i + 1}" difficulty="${d}"><Level seed="s${i}" /></connection>`)
  }
  L.push('      <Radiation Amount="-200" Enabled="False" />')
  L.push('    </map>')
  L.push('    <cargo />')
  L.push('    <pets />')
  L.push('    <permadeaths />')
  L.push('    <stats totalplaytime="25151" totalpassedlevels="19" />')
  L.push('    <TraitorManager version="1.13.4.0" />')
  L.push('  </MultiPlayerCampaign>')
  L.push('</Gamesession>')
  return L.join('\r\n')
}

export function fixtureSavePath(): string {
  const p = join(tmpdir(), 'bse-fixture.save')
  if (existsSync(p)) return p
  const sub = (name: string) =>
    new Uint8Array(gzipSync(Buffer.from(`<Submarine name="${name}" />`, 'utf-8')))
  const container = writeArchive([
    { name: 'Dugong.sub', data: sub('Dugong') },
    { name: 'gamesession.xml', data: new Uint8Array(Buffer.from(gamesessionXml(), 'utf-8')) },
    { name: 'Orca2.sub', data: sub('Orca2') },
  ])
  writeFileSync(p, gzipSync(container))
  return p
}
