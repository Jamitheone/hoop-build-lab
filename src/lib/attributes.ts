// The attribute list a player edits. Gates the user enters pick from these names.
export const ATTRIBUTE_GROUPS: { group: string; names: string[] }[] = [
  { group: 'Shooting', names: ['Three-Point', 'Mid-Range', 'Free Throw'] },
  { group: 'Playmaking', names: ['Ball Handle', 'Speed With Ball', 'Pass Accuracy'] },
  { group: 'Finishing', names: ['Driving Dunk', 'Close Shot', 'Driving Layup', 'Standing Dunk', 'Post Control'] },
  { group: 'Defense', names: ['Perimeter Defense', 'Steal', 'Block', 'Interior Defense', 'Def Rebound', 'Off Rebound'] },
  { group: 'Physicals', names: ['Speed', 'Agility', 'Vertical', 'Strength'] },
];

export const ALL_ATTRIBUTES: string[] = ATTRIBUTE_GROUPS.flatMap((g) => g.names);

export const MAX_ATTR = 99;
