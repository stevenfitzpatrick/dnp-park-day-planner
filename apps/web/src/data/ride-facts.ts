export type RideFacts = {
  minHeightCm: number | null | "unknown";
  minHeightToDriveAloneCm?: number;
  kind: "family" | "thrill" | "unknown";
  hasPremierAccess: boolean;
  hasSingleRider: boolean;
  hasParentSwap: boolean;
};

export const UNCHECKED_RIDE: RideFacts = {
  minHeightCm: "unknown",
  kind: "unknown",
  hasPremierAccess: false,
  hasSingleRider: false,
  hasParentSwap: false,
};

const family: RideFacts = {
  minHeightCm: null,
  kind: "family",
  hasPremierAccess: false,
  hasSingleRider: false,
  hasParentSwap: false,
};
const familyWithPremierAccess: RideFacts = { ...family, hasPremierAccess: true };
const thrill = (minHeightCm: number): RideFacts => ({
  minHeightCm,
  kind: "thrill",
  hasPremierAccess: false,
  hasSingleRider: false,
  hasParentSwap: false,
});
const thrillWithPremierAccess = (minHeightCm: number): RideFacts => ({
  ...thrill(minHeightCm),
  hasPremierAccess: true,
});

const withSingleRider = (facts: RideFacts): RideFacts => ({ ...facts, hasSingleRider: true });
const withParentSwap = (facts: RideFacts): RideFacts => ({ ...facts, hasParentSwap: true });

const factsByName = {
  Autopia: [
    "3a1cd3f7-9c42-4f9b-90fa-dab7ba113862",
    { ...familyWithPremierAccess, minHeightCm: 81, minHeightToDriveAloneCm: 132 },
  ],
  "Avengers Assemble: Flight Force": [
    "ff2e7d6f-5aaf-47b8-8695-53a66e9fe073",
    withParentSwap(withSingleRider(thrillWithPremierAccess(120))),
  ],
  "Big Thunder Mountain": [
    "852d957c-382e-4afb-bb74-70c9a79055df",
    withParentSwap(thrillWithPremierAccess(102)),
  ],
  "Snow White and the Seven Dwarfs": ["8ed1472a-4d2e-47f1-b848-353de0bc3670", family],
  "Buzz Lightyear Laser Blast": ["03992704-698d-474b-a721-a5ac3498edb9", familyWithPremierAccess],
  "Cars Race Rally": ["d944b02c-12ce-4176-ac62-6a936f180b5c", family],
  "Cars Road Trip": ["449a20d8-9bfd-4b2b-b437-38a279aa8d88", familyWithPremierAccess],
  "Casey Jr. Circus Train": ["7ff5d512-aed5-479a-8b3d-9bd1efb4177b", family],
  "Crush's Coaster": [
    "f0d4b531-e291-471b-9527-00410c2bbd65",
    withParentSwap(withSingleRider(thrillWithPremierAccess(107))),
  ],
  "Disneyland Railroad Discoveryland": ["351af0dc-cd77-45f5-b6c2-a59e871b5a43", family],
  "Disneyland Railroad Fantasyland": ["0216ad22-bada-4303-9635-d7350a942fbc", family],
  "Disneyland Railroad Frontierland": ["53895b6d-d25d-4e08-a489-0c3d47dd183f", family],
  "Disneyland Railroad Main Street": ["a5afa85c-ee58-4f47-8626-fa4057e7d266", family],
  "Dumbo the Flying Elephant": ["46406e4a-4a02-4d30-89bc-ef1ed63c1ff9", family],
  "Frozen Ever After": [
    "630e2675-f9fc-4984-ba83-03daf5fc89ed",
    withSingleRider(familyWithPremierAccess),
  ],
  "Indiana Jones and the Temple of Peril": [
    "5d0ce227-7ad0-4402-a95b-6cf56f25a8ec",
    withParentSwap(withSingleRider(thrillWithPremierAccess(140))),
  ],
  "It's a Small World": ["ce87a0fe-c644-475e-abb6-9727e05cebff", familyWithPremierAccess],
  "Lancelot's Carousel": ["ced30c44-9b79-45de-a8c9-6347298756c1", family],
  "Storybook Land Canal Boats": ["9056906c-0030-4951-be5e-44ac1f273491", family],
  "Flying Carpets Over Agrabah": ["8e229723-51c1-4668-b956-5bc45305acd9", family],
  "Pinocchio's Daring Journey": ["594dabd8-ddc1-4835-aafa-f654e10ed2db", family],
  "Mad Hatter's Tea Cups": ["bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de", family],
  "Main Street Vehicles": ["d6c61231-8f9b-40fa-943a-fe1454e185e7", family],
  "Mickey's PhilharMagic": [
    "a970c245-4924-48bd-bced-efc14850b116",
    { ...family, minHeightCm: "unknown" },
  ],
  Orbitron: ["f0525c25-4ea2-49b7-aab5-150b27658fb6", familyWithPremierAccess],
  "Peter Pan's Flight": ["7c5b2c2d-1082-4e5c-b155-dc492db16e6e", familyWithPremierAccess],
  "Phantom Manor": ["14f756d6-d6fa-4200-8b41-db84ba294fa6", familyWithPremierAccess],
  "Pirates of the Caribbean": ["0d822af0-bf02-47a7-bc29-672d2fa4f7ab", familyWithPremierAccess],
  "RC Racer": [
    "15bad9c3-8378-4ac5-ab90-2f8d0ee09d26",
    withParentSwap(withSingleRider(thrill(120))),
  ],
  "Tangled Spin": ["25556e4e-aa6c-41ff-b196-29967362345e", familyWithPremierAccess],
  "Ratatouille: The Adventure": [
    "73e1c590-ef8f-496c-bf6c-d7e7fde0c7df",
    withSingleRider(familyWithPremierAccess),
  ],
  "Slinky Dog Zigzag Spin": ["337bce77-57bd-49c7-83d7-662f16c162ea", family],
  "Spider-Man W.E.B. Adventure": [
    "f710814b-232d-4469-aad7-d98b328a15b7",
    withSingleRider(familyWithPremierAccess),
  ],
  "Star Tours": [
    "5d10b8b2-7d34-4794-8857-76688e5864bc",
    withParentSwap(thrillWithPremierAccess(102)),
  ],
  "Star Wars Hyperspace Mountain": [
    "ddca340c-7ba1-4f23-89eb-0d3d52c84bda",
    withParentSwap(withSingleRider(thrillWithPremierAccess(120))),
  ],
  "The Twilight Zone Tower of Terror": [
    "d2ec9363-a215-4904-b297-b66734ea9a00",
    withParentSwap(thrillWithPremierAccess(102)),
  ],
  "Thunder Mesa Riverboat Landing": ["323bec06-fef7-4a60-989d-e3fcf9d3db7e", family],
  "Toy Soldiers Parachute Drop": [
    "a10b25e2-3176-449a-a8a5-4119902887bb",
    withParentSwap(withSingleRider(thrill(81))),
  ],
} satisfies Record<string, [string, RideFacts]>;

export const rideFacts: ReadonlyMap<string, RideFacts> = new Map(Object.values(factsByName));

export type RideName = keyof typeof factsByName;

export const rideNames: ReadonlyMap<string, string> = new Map(
  Object.entries(factsByName).map(([name, [id]]) => [id, name]),
);
