import React, { useEffect, useRef, useState } from "react";
import {
  Bug,
  Flower2,
  BookOpen,
  Sun,
  Wind,
  CloudRain,
  Flame,
  ShieldAlert,
  Sprout,
  RefreshCw,
  Award,
  Sparkles,
  Thermometer,
  Users,
  Volume2,
  VolumeX,
  CheckCircle2,
  Compass,
  Crown,
  Home,
} from "lucide-react";

const FLOWER_SPECIES = {
  citrus: {
    id: "citrus",
    name: "Azahar de Cítricos",
    shortName: "Cítricos",
    color: "#FFFBEB",
    petal: "#FDE68A",
    center: "#F59E0B",
    nectarValue: 18,
    pollenValue: 12,
    fruitLabel: "Naranja",
    fruitColor: "#F97316",
  },
  clover: {
    id: "clover",
    name: "Trébol de Pradera",
    shortName: "Trébol",
    color: "#FDF2F8",
    petal: "#FBCFE8",
    center: "#DB2777",
    nectarValue: 15,
    pollenValue: 16,
    fruitLabel: "Semilla",
    fruitColor: "#16A34A",
  },
  eucalyptus: {
    id: "eucalyptus",
    name: "Eucalipto",
    shortName: "Eucalipto",
    color: "#F0FDF4",
    petal: "#BBF7D0",
    center: "#CA8A04",
    nectarValue: 22,
    pollenValue: 10,
    fruitLabel: "Cápsula",
    fruitColor: "#65A30D",
  },
};

const SEASONS = [
  {
    id: "spring",
    name: "Primavera",
    nectarMult: 1.35,
    pestRisk: 0.45,
    tempBase: 24,
    flowerBoost: 7,
  },
  {
    id: "summer",
    name: "Verano",
    nectarMult: 1.05,
    pestRisk: 0.75,
    tempBase: 31,
    flowerBoost: 2,
  },
  {
    id: "autumn",
    name: "Otoño",
    nectarMult: 0.85,
    pestRisk: 0.55,
    tempBase: 20,
    flowerBoost: 0,
  },
  {
    id: "winter",
    name: "Invierno",
    nectarMult: 0.45,
    pestRisk: 0.15,
    tempBase: 13,
    flowerBoost: -4,
  },
];

const WEATHER_TYPES = {
  sunny: {
    id: "sunny",
    name: "Despejado",
    icon: "sun",
    nectarMult: 1.0,
    driftMult: 1.0,
    windX: 0,
    rainEnergyDrain: 1.0,
    tempDelta: 0,
    desc: "Día tranquilo y luminoso: es muy fácil volar, juntar néctar y llevar polen de flor en flor.",
  },
  windy: {
    id: "windy",
    name: "Viento Fuerte",
    icon: "wind",
    nectarMult: 0.9,
    driftMult: 1.75,
    windX: -0.95,
    rainEnergyDrain: 1.15,
    tempDelta: -1.5,
    desc: "El viento empuja a la abeja y hace que el humo o líquido de fumigación llegue más lejos.",
  },
  rainy: {
    id: "rainy",
    name: "Lluvia",
    icon: "rain",
    nectarMult: 0.55,
    driftMult: 0.35,
    windX: -0.35,
    rainEnergyDrain: 2.1,
    tempDelta: -3.5,
    desc: "Volar con lluvia cansa más a la abeja y baja el néctar, pero lava parte de los restos químicos.",
  },
  heatwave: {
    id: "heatwave",
    name: "Ola de Calor / Sequía",
    icon: "heat",
    nectarMult: 0.65,
    driftMult: 1.25,
    windX: 0.2,
    rainEnergyDrain: 1.1,
    tempDelta: 4.5,
    desc: "Hace mucho calor: hay menos néctar y conviene llevar agua del charco a la colmena para refrescar.",
  },
};

const BASE_FLOWER_POSITIONS = [
  [220, 145], [275, 185], [190, 225], [320, 130], [355, 215], [250, 265],
  [390, 165], [435, 235], [310, 295], [475, 145], [515, 205], [415, 295],
  [165, 315], [235, 345], [365, 340], [465, 325], [535, 285], [295, 210],
];

const EXTRA_SPRING_POSITIONS = [
  [205, 118], [260, 122], [385, 120], [445, 122],
  [175, 272], [340, 255], [495, 255], [285, 368],
  [425, 368], [525, 155],
];

const SECONDARY_HIVE_SPOTS = [
  { x: 112, y: 118, label: "Colmena 2" },
  { x: 565, y: 118, label: "Colmena 3" },
  { x: 565, y: 375, label: "Colmena 4" },
];

function buildFlowersForSeason(season) {
  const speciesKeys = Object.keys(FLOWER_SPECIES);
  const delta = season.flowerBoost || 0;
  let coords = [...BASE_FLOWER_POSITIONS];

  if (delta > 0) {
    coords = [...coords, ...EXTRA_SPRING_POSITIONS.slice(0, delta)];
  } else if (delta < 0) {
    coords = coords.slice(0, Math.max(8, coords.length + delta));
  }

  return coords.map(([x, y], idx) => {
    const spKey = speciesKeys[idx % speciesKeys.length];
    return {
      id: idx + 1,
      x,
      y,
      species: spKey,
      nectar: season.id === "spring" ? 100 : 85,
      pollen: season.id === "spring" ? 100 : 85,
      pollinated: false,
      pollinatedCount: 0,
      fruitProgress: 0,
      fruitReady: false,
      swayPhase: idx * 0.7,
    };
  });
}

function createInitialCells() {
  return Array.from({ length: 24 }, (_, idx) => {
    if (idx < 6) return { id: idx, type: "brood", fill: 85, capped: true };
    if (idx < 11) return { id: idx, type: "pollen", fill: 70, capped: false };
    if (idx < 19) return { id: idx, type: "nectar", fill: 65, capped: false };
    return { id: idx, type: "honey", fill: 100, capped: true };
  });
}

function playTone(enabled, freq = 520, duration = 0.08, type = "sine") {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close().catch(() => {}), (duration + 0.05) * 1000);
  } catch {
    // Ignorar si el navegador bloquea audio
  }
}

export default function App() {
  const [audienceMode, setAudienceMode] = useState("kids");
  const [soundOn, setSoundOn] = useState(true);
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [weatherId, setWeatherId] = useState("sunny");
  const [dayProgress, setDayProgress] = useState(18);
  const [dayCount, setDayCount] = useState(1);

  // Población, reinas y colmenas nuevas por enjambrazón
  const [beePopulation, setBeePopulation] = useState(45);
  const [queensCount, setQueensCount] = useState(1);
  const [extraHives, setExtraHives] = useState([]);

  const [beeNectar, setBeeNectar] = useState(0);
  const [beePollen, setBeePollen] = useState(0);
  const [beeWater, setBeeWater] = useState(0);
  const [beePollenSpecies, setBeePollenSpecies] = useState(null);
  const [beeEnergy, setBeeEnergy] = useState(100);
  const [beeDisoriented, setBeeDisoriented] = useState(0);

  const [deliveriesCount, setDeliveriesCount] = useState(0);
  const [waterDeliveriesCount, setWaterDeliveriesCount] = useState(0);
  const [cells, setCells] = useState(createInitialCells);
  const [harvestedHoney, setHarvestedHoney] = useState(12);
  const [pollinatedTotal, setPollinatedTotal] = useState(2);
  const [bufferStrip, setBufferStrip] = useState(false);
  const [sublethalLoad, setSublethalLoad] = useState(4);
  const [hiveTemp, setHiveTemp] = useState(35.0);

  const [workers, setWorkers] = useState({
    foragers: 45,
    ventilators: 20,
    nurses: 35,
  });

  const [sprayState, setSprayState] = useState({
    active: false,
    warning: true,
    timer: 0,
    intensity: 1.0,
  });

  const [showNotebook, setShowNotebook] = useState(false);
  const [activeNoteTab, setActiveNoteTab] = useState("life");
  const [toast, setToast] = useState(
    "¡Hola! Mueve la abeja con las flechas del teclado o tocando el mapa para visitar las flores."
  );

  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const targetPosRef = useRef(null);
  const flowersRef = useRef(buildFlowersForSeason(SEASONS[0]));
  const weatherRef = useRef(weatherId);
  const sprayRef = useRef(sprayState);
  const bufferRef = useRef(bufferStrip);
  const seasonRef = useRef(SEASONS[seasonIdx]);
  const extraHivesRef = useRef(extraHives);
  const soundRef = useRef(soundOn);

  const beeRef = useRef({
    x: 105,
    y: 230,
    vx: 0,
    vy: 0,
    angle: 0,
    nectar: 0,
    pollen: 0,
    water: 0,
    pollenSpecies: null,
    energy: 100,
    disoriented: 0,
    wingPhase: 0,
  });

  useEffect(() => {
    weatherRef.current = weatherId;
  }, [weatherId]);

  useEffect(() => {
    sprayRef.current = sprayState;
  }, [sprayState]);

  useEffect(() => {
    bufferRef.current = bufferStrip;
  }, [bufferStrip]);

  useEffect(() => {
    seasonRef.current = SEASONS[seasonIdx];
  }, [seasonIdx]);

  useEffect(() => {
    extraHivesRef.current = extraHives;
  }, [extraHives]);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const currentSeason = SEASONS[seasonIdx];
  const currentWeather = WEATHER_TYPES[weatherId];

  const pushMessage = (msg) => {
    setToast(msg);
  };

  const cycleWeatherManual = () => {
    const order = ["sunny", "windy", "rainy", "heatwave"];
    const next = order[(order.indexOf(weatherId) + 1) % order.length];
    setWeatherId(next);
    pushMessage(`Cambió el clima a ${WEATHER_TYPES[next].name}. ${WEATHER_TYPES[next].desc}`);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Crecimiento del enjambre, nacimiento de reina y aparición de nueva colmena
  useEffect(() => {
    const growthTimer = setInterval(() => {
      const tempOk = Math.abs(hiveTemp - 35.0) <= 2.2;
      const nurseBoost = workers.nurses >= 25 ? 2.2 : 0.8;
      const seasonBoost = seasonRef.current.id === "spring" ? 1.5 : 1.0;

      setBeePopulation((prevPop) => {
        const deltaPop = tempOk ? nurseBoost * seasonBoost : -0.6;
        const nextPop = Math.max(20, Math.min(110, Math.round(prevPop + deltaPop)));

        if (nextPop >= 100 && extraHivesRef.current.length < SECONDARY_HIVE_SPOTS.length) {
          const spot = SECONDARY_HIVE_SPOTS[extraHivesRef.current.length];
          setQueensCount((q) => q + 1);
          setExtraHives((hList) => [...hList, spot]);
          playTone(soundRef.current, 920, 0.16, "triangle");
          pushMessage(
            `¡Nació una nueva reina y creció el enjambre! Se formó la ${spot.label} en el campo.`
          );
          return 55;
        }

        return nextPop;
      });
    }, 2500);

    return () => clearInterval(growthTimer);
  }, [hiveTemp, workers.nurses]);

  // Ciclo temporal, estaciones (más flores en primavera), clima, temperatura y fumigación
  useEffect(() => {
    const interval = setInterval(() => {
      setDayProgress((prev) => {
        if (prev >= 100) {
          const nextIdx = (seasonIdx + 1) % SEASONS.length;
          const nextSeason = SEASONS[nextIdx];
          const weatherKeys = Object.keys(WEATHER_TYPES);
          const randomWeather = weatherKeys[Math.floor(Math.random() * weatherKeys.length)];

          setDayCount((d) => d + 1);
          setSeasonIdx(nextIdx);
          flowersRef.current = buildFlowersForSeason(nextSeason);
          setWeatherId(randomWeather);

          pushMessage(
            nextSeason.id === "spring"
              ? `¡Llegó la Primavera! Florecieron más flores en el campo y el clima es ${WEATHER_TYPES[randomWeather].name}.`
              : `¡Pasó un día! Ahora estamos en ${nextSeason.name} y el clima es ${WEATHER_TYPES[randomWeather].name}.`
          );
          return 0;
        }
        return prev + 2;
      });

      flowersRef.current = flowersRef.current.map((f) => {
        const w = WEATHER_TYPES[weatherRef.current];
        const regenBoost =
          seasonRef.current.nectarMult *
          w.nectarMult *
          (f.pollinated ? 1.2 : 1.0) *
          (w.id === "rainy" ? 1.15 : 1.0);
        const nextFruit =
          f.pollinated && !f.fruitReady ? Math.min(100, f.fruitProgress + 4) : f.fruitProgress;
        return {
          ...f,
          nectar: Math.min(100, f.nectar + 1.8 * regenBoost),
          pollen: Math.min(100, f.pollen + 1.5 * regenBoost),
          fruitProgress: nextFruit,
          fruitReady: nextFruit >= 100 ? true : f.fruitReady,
          swayPhase: f.swayPhase + (w.id === "windy" ? 0.24 : 0.08),
        };
      });

      setSprayState((prev) => {
        const nextTimer = prev.timer + 1;
        if (!prev.active && nextTimer >= 12) {
          return { active: true, warning: false, timer: 0, intensity: 1.0 };
        }
        if (prev.active && nextTimer >= 6) {
          return { active: false, warning: true, timer: 0, intensity: 1.0 };
        }
        return {
          ...prev,
          timer: nextTimer,
          warning: !prev.active && nextTimer >= 8,
        };
      });

      setHiveTemp((prevTemp) => {
        const w = WEATHER_TYPES[weatherRef.current];
        const ambientEffect = (seasonRef.current.tempBase - 22) * 0.12 + w.tempDelta * 0.22;
        const coolingEffect = workers.ventilators * 0.022;
        const targetTemp = 35.0 + ambientEffect - coolingEffect + (prevTemp - 35.0) * 0.4;
        const clamped = Math.max(29.0, Math.min(40.5, targetTemp));
        return Number((prevTemp * 0.65 + clamped * 0.35).toFixed(1));
      });

      setCells((prevCells) =>
        prevCells.map((c) => {
          if (c.type === "nectar" && c.fill >= 75) {
            return { ...c, type: "honey", fill: 100, capped: true };
          }
          if (c.type === "nectar") {
            const ventBonus = workers.ventilators * 0.14;
            return { ...c, fill: Math.min(100, c.fill + 3 + ventBonus) };
          }
          return c;
        })
      );

      if (weatherRef.current === "rainy") {
        setSublethalLoad((s) => Math.max(0, Number((s - 0.35).toFixed(1))));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [seasonIdx, workers.ventilators]);

  // Loop principal del Canvas 2D
  useEffect(() => {
    let animId;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const width = canvas.width;
      const height = canvas.height;
      const bee = beeRef.current;
      const w = WEATHER_TYPES[weatherRef.current];

      let ax = 0;
      let ay = 0;
      const keys = keysRef.current;

      if (keys["arrowleft"] || keys["a"]) ax -= 0.45;
      if (keys["arrowright"] || keys["d"]) ax += 0.45;
      if (keys["arrowup"] || keys["w"]) ay -= 0.45;
      if (keys["arrowdown"] || keys["s"]) ay += 0.45;

      if (ax !== 0 || ay !== 0) {
        targetPosRef.current = null;
      } else if (targetPosRef.current) {
        const dx = targetPosRef.current.x - bee.x;
        const dy = targetPosRef.current.y - bee.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          ax = (dx / dist) * 0.36;
          ay = (dy / dist) * 0.36;
        } else {
          targetPosRef.current = null;
        }
      }

      ax += w.windX * 0.085;
      if (w.id === "windy") {
        ay += Math.sin(performance.now() * 0.008) * 0.04;
      }

      if (bee.disoriented > 0) {
        ax += Math.sin(performance.now() * 0.02) * 0.25;
        ay += Math.cos(performance.now() * 0.017) * 0.25;
        bee.disoriented = Math.max(0, bee.disoriented - 0.35);
        setBeeDisoriented(Math.round(bee.disoriented));
      }

      bee.vx = (bee.vx + ax) * 0.9;
      bee.vy = (bee.vy + ay) * 0.9;
      bee.x = Math.max(24, Math.min(width - 24, bee.x + bee.vx));
      bee.y = Math.max(24, Math.min(height - 24, bee.y + bee.vy));
      bee.wingPhase += 0.65;

      const speed = Math.hypot(bee.vx, bee.vy);
      if (speed > 0.25) {
        bee.angle = Math.atan2(bee.vy, bee.vx);
      }

      const moveDrain = speed > 0.3 ? 0.025 * w.rainEnergyDrain : 0.006 * w.rainEnergyDrain;
      bee.energy = Math.max(12, bee.energy - moveDrain);
      setBeeEnergy(Math.round(bee.energy));

      // Interacción con la colmena principal o colmenas nuevas
      const hiveX = 76;
      const hiveY = 230;
      const nearMainHive = Math.hypot(bee.x - hiveX, bee.y - hiveY) < 48;
      const nearExtraHive = extraHivesRef.current.some(
        (h) => Math.hypot(bee.x - h.x, bee.y - h.y) < 42
      );

      if (nearMainHive || nearExtraHive) {
        if (bee.nectar > 0 || bee.pollen > 0 || bee.water > 0) {
          const addedNectar = bee.nectar;
          const addedPollen = bee.pollen;
          const addedWater = bee.water;

          bee.nectar = 0;
          bee.pollen = 0;
          bee.water = 0;
          bee.pollenSpecies = null;
          bee.energy = Math.min(100, bee.energy + 35);

          setBeeNectar(0);
          setBeePollen(0);
          setBeeWater(0);
          setBeePollenSpecies(null);
          setBeeEnergy(Math.round(bee.energy));

          if (addedNectar > 0 || addedPollen > 0) {
            setDeliveriesCount((c) => c + 1);
            setBeePopulation((p) => Math.min(110, p + 4));
          }
          if (addedWater > 0) {
            setWaterDeliveriesCount((c) => c + 1);
            setHiveTemp((t) => Number(Math.max(33.5, t - addedWater * 0.04).toFixed(1)));
          }

          setCells((prev) => {
            const copy = prev.map((c) => ({ ...c }));
            let remN = addedNectar;
            for (const c of copy) {
              if (remN <= 0) break;
              if (c.type === "nectar" && c.fill < 100) {
                const space = 100 - c.fill;
                const put = Math.min(space, remN);
                c.fill += put;
                remN -= put;
              }
            }
            let remP = addedPollen;
            for (const c of copy) {
              if (remP <= 0) break;
              if (c.type === "pollen" && c.fill < 100) {
                const space = 100 - c.fill;
                const put = Math.min(space, remP);
                c.fill += put;
                remP -= put;
              }
            }
            return copy;
          });

          playTone(soundRef.current, 660, 0.1, "triangle");
          const parts = [];
          if (addedNectar > 0) parts.push(`+${addedNectar} de néctar`);
          if (addedPollen > 0) parts.push(`+${addedPollen} de polen`);
          if (addedWater > 0) parts.push(`+${addedWater} de agua para refrescar`);
          pushMessage(
            `¡Bien hecho! Dejaste ${parts.join(", ")} y la familia de abejas creció un poco más.`
          );
        } else if (bee.energy < 95) {
          bee.energy = Math.min(100, bee.energy + 1.2);
          setBeeEnergy(Math.round(bee.energy));
        }
      }

      // Interacción con el agua limpia
      const pondX = 135;
      const pondY = 395;
      if (Math.hypot(bee.x - pondX, bee.y - pondY) < 34 && bee.water < 25) {
        bee.water = Math.min(25, bee.water + 2);
        bee.energy = Math.min(100, bee.energy + 0.6);
        setBeeWater(bee.water);
        setBeeEnergy(Math.round(bee.energy));
        if (bee.water === 2 || bee.water === 25) {
          playTone(soundRef.current, 540, 0.06, "sine");
          pushMessage("¡Cargaste agua limpia! Llévala a la colmena para ayudar a enfriarla.");
        }
      }

      // Interacción con flores
      flowersRef.current = flowersRef.current.map((f) => {
        const dist = Math.hypot(bee.x - f.x, bee.y - f.y);
        if (dist < 26 && (f.nectar > 8 || f.pollen > 8)) {
          const sp = FLOWER_SPECIES[f.species];
          let didPollinate = false;

          if (bee.pollenSpecies && bee.pollenSpecies === f.species && !f.pollinated) {
            didPollinate = true;
            f.pollinated = true;
            f.pollinatedCount += 1;
            f.fruitProgress = 25;
            setPollinatedTotal((p) => p + 1);
          }

          const takeN = Math.min(f.nectar, sp.nectarValue);
          const takeP = Math.min(f.pollen, sp.pollenValue);
          f.nectar = Math.max(0, f.nectar - takeN * 0.55);
          f.pollen = Math.max(0, f.pollen - takeP * 0.55);

          bee.nectar = Math.min(60, bee.nectar + Math.round(takeN * 0.55));
          bee.pollen = Math.min(40, bee.pollen + Math.round(takeP * 0.55));
          bee.pollenSpecies = f.species;
          bee.energy = Math.max(15, bee.energy - 1.2 * w.rainEnergyDrain);

          setBeeNectar(bee.nectar);
          setBeePollen(bee.pollen);
          setBeePollenSpecies(bee.pollenSpecies);
          setBeeEnergy(Math.round(bee.energy));

          if (didPollinate) {
            playTone(soundRef.current, 880, 0.12, "sine");
            pushMessage(
              `¡Polinizaste una flor de ${sp.shortName}! Ahora podrá formar ${sp.fruitLabel.toLowerCase()}.`
            );
          }
        }
        return f;
      });

      // Zona de plaguicidas (derecha)
      const spray = sprayRef.current;
      const driftReach = Math.round(95 * w.driftMult);
      const sprayLeftX = (bufferRef.current ? 635 : 595) - (driftReach - 95);
      if (spray.active && bee.x > sprayLeftX) {
        bee.disoriented = Math.min(100, bee.disoriented + 2.8 * w.driftMult);
        bee.energy = Math.max(10, bee.energy - 0.5);
        setBeeDisoriented(Math.round(bee.disoriented));
        setBeeEnergy(Math.round(bee.energy));
        setSublethalLoad((s) => Math.min(100, Number((s + 0.35 * w.driftMult).toFixed(1))));
        playTone(soundRef.current, 210, 0.07, "sawtooth");
        pushMessage(
          w.id === "windy"
            ? "¡Cuidado! El viento arrastra la fumigación más lejos. ¡Vuelve hacia la colmena!"
            : "¡Cuidado! Hay fumigación en el cultivo vecino. ¡Aléjate hacia la izquierda!"
        );
      }

      // Dibujo del escenario
      ctx.clearRect(0, 0, width, height);

      const skyGrad = ctx.createLinearGradient(0, 0, 0, 115);
      if (w.id === "rainy") {
        skyGrad.addColorStop(0, "#94A3B8");
        skyGrad.addColorStop(1, "#CBD5E1");
      } else if (w.id === "heatwave") {
        skyGrad.addColorStop(0, "#FDE68A");
        skyGrad.addColorStop(1, "#FEF3C7");
      } else {
        skyGrad.addColorStop(0, "#BAE6FD");
        skyGrad.addColorStop(1, "#E0F2FE");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, 115);

      if (w.id === "sunny" || w.id === "heatwave") {
        ctx.fillStyle = w.id === "heatwave" ? "#F97316" : "#FACC15";
        ctx.beginPath();
        ctx.arc(690, 44, w.id === "heatwave" ? 26 : 22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#E2E8F0";
        ctx.beginPath();
        ctx.arc(670, 42, 20, 0, Math.PI * 2);
        ctx.arc(692, 42, 24, 0, Math.PI * 2);
        ctx.arc(715, 44, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      if (w.id === "windy") {
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 1.6;
        const t = performance.now() * 0.08;
        for (let i = 0; i < 6; i++) {
          const wy = 25 + i * 16;
          const wx = ((width - ((t + i * 130) % (width + 120))) + width) % (width + 120);
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx - 48, wy + 3);
          ctx.stroke();
        }
      }

      const fieldGrad = ctx.createLinearGradient(0, 115, 0, height);
      if (w.id === "heatwave") {
        fieldGrad.addColorStop(0, "#BEF264");
        fieldGrad.addColorStop(1, "#A3E635");
      } else {
        fieldGrad.addColorStop(0, "#86EFAC");
        fieldGrad.addColorStop(1, "#4ADE80");
      }
      ctx.fillStyle = fieldGrad;
      ctx.fillRect(0, 115, width, height - 115);

      // Bebedero de agua limpia
      ctx.fillStyle = "#38BDF8";
      ctx.beginPath();
      ctx.ellipse(pondX, pondY, 36, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#0C4A6E";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Agua limpia", pondX, pondY + 32);

      // Parcela agrícola derecha
      ctx.fillStyle = "#E7E5E4";
      ctx.fillRect(width - 135, 115, 135, height - 115);
      ctx.strokeStyle = "#A8A29E";
      ctx.strokeRect(width - 135, 115, 135, height - 115);
      ctx.fillStyle = "#57534E";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("Cultivo vecino", width - 68, 136);

      if (bufferRef.current) {
        ctx.fillStyle = "#F472B6";
        for (let y = 130; y < height - 25; y += 26) {
          ctx.beginPath();
          ctx.arc(width - 146, y, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#9D174D";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText("Franja floral", width - 152, height - 10);
      }

      if (spray.active) {
        const cloudWidth = driftReach + 40;
        const grad = ctx.createLinearGradient(width - cloudWidth, 0, width, 0);
        grad.addColorStop(0, "rgba(239, 68, 68, 0.0)");
        grad.addColorStop(0.55, "rgba(239, 68, 68, 0.24)");
        grad.addColorStop(1, "rgba(220, 38, 38, 0.45)");
        ctx.fillStyle = grad;
        ctx.fillRect(width - cloudWidth, 115, cloudWidth, height - 115);

        ctx.fillStyle = "#991B1B";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(
          w.id === "windy" ? "FUMIGACIÓN + VIENTO" : "FUMIGANDO",
          width - Math.min(130, cloudWidth - 20),
          156
        );
      } else if (spray.warning) {
        ctx.fillStyle = "#B45309";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("Pronto fumigarán", width - 85, 156);
      }

      // Colmena principal
      ctx.fillStyle = "#D97706";
      ctx.fillRect(hiveX - 28, hiveY - 22, 56, 44);
      ctx.fillStyle = "#92400E";
      ctx.fillRect(hiveX - 32, hiveY - 28, 64, 8);
      ctx.fillStyle = "#451A03";
      ctx.fillRect(hiveX - 10, hiveY + 6, 20, 10);
      ctx.fillStyle = "#78350F";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("Colmena 1", hiveX, hiveY + 36);

      // Nuevas colmenas formadas por enjambrazón y nueva reina
      for (const h of extraHivesRef.current) {
        ctx.fillStyle = "#F59E0B";
        ctx.fillRect(h.x - 22, h.y - 17, 44, 34);
        ctx.fillStyle = "#78350F";
        ctx.fillRect(h.x - 25, h.y - 22, 50, 6);
        ctx.fillStyle = "#451A03";
        ctx.fillRect(h.x - 7, h.y + 4, 14, 8);
        ctx.fillStyle = "#78350F";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText(h.label, h.x, h.y + 28);
      }

      // Flores
      for (const f of flowersRef.current) {
        const sp = FLOWER_SPECIES[f.species];
        const swayX = Math.sin(f.swayPhase) * (w.id === "windy" ? 4.5 : 1.5);
        const fx = f.x + swayX;
        const fy = f.y;

        if (f.pollinated) {
          ctx.strokeStyle = "rgba(34, 197, 94, 0.65)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fx, fy, 17, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = sp.petal;
        for (let p = 0; p < 5; p++) {
          const ang = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(ang) * 7, fy + Math.sin(ang) * 7, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = sp.center;
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fill();

        if (f.fruitReady) {
          ctx.fillStyle = sp.fruitColor;
          ctx.beginPath();
          ctx.arc(fx + 12, fy - 10, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (w.id === "rainy") {
        ctx.strokeStyle = "rgba(30, 64, 175, 0.42)";
        ctx.lineWidth = 1.4;
        const rt = performance.now() * 0.25;
        for (let r = 0; r < 42; r++) {
          const rx = ((r * 57 + rt * 0.4) % width);
          const ry = ((r * 37 + rt) % height);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + 12);
          ctx.stroke();
        }
      }

      // Abeja
      ctx.save();
      ctx.translate(bee.x, bee.y);
      ctx.rotate(bee.angle);

      const wingLift = Math.sin(bee.wingPhase) * 4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
      ctx.beginPath();
      ctx.ellipse(-2, -8 + wingLift * 0.4, 7, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-2, 8 - wingLift * 0.4, 7, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bee.disoriented > 15 ? "#EF4444" : "#FACC15";
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1E293B";
      ctx.fillRect(-5, -6.5, 3, 13);
      ctx.fillRect(1, -6.5, 3, 13);

      if (bee.pollen > 0) {
        ctx.fillStyle = "#F59E0B";
        ctx.beginPath();
        ctx.arc(-3, 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (bee.water > 0) {
        ctx.fillStyle = "#0284C7";
        ctx.beginPath();
        ctx.arc(6, -6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleCanvasClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    targetPosRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const harvestCappedHoney = () => {
    const cappedHoneyCells = cells.filter((c) => c.type === "honey" && c.capped);
    if (cappedHoneyCells.length <= 2) {
      pushMessage("Deja al menos 2 celdas con miel tapada para que las abejas tengan comida.");
      return;
    }
    const toTake = cappedHoneyCells.slice(0, 2).map((c) => c.id);
    setCells((prev) =>
      prev.map((c) =>
        toTake.includes(c.id) ? { ...c, type: "nectar", fill: 15, capped: false } : c
      )
    );
    setHarvestedHoney((h) => h + 6);
    playTone(soundOn, 740, 0.12, "triangle");
    pushMessage("¡Genial! Cosechaste 6 kg de miel y dejaste comida guardada para la colmena.");
  };

  const adjustRole = (role, delta) => {
    setWorkers((prev) => {
      const nextVal = prev[role] + delta;
      if (nextVal < 5) return prev;
      const otherKeys = Object.keys(prev).filter((k) => k !== role);
      const firstOther = otherKeys[0];
      const secondOther = otherKeys[1];
      if (delta > 0 && prev[firstOther] > 5) {
        return { ...prev, [role]: nextVal, [firstOther]: prev[firstOther] - delta };
      }
      if (delta > 0 && prev[secondOther] > 5) {
        return { ...prev, [role]: nextVal, [secondOther]: prev[secondOther] - delta };
      }
      if (delta < 0) {
        return { ...prev, [role]: nextVal, [firstOther]: prev[firstOther] - delta };
      }
      return prev;
    });
  };

  const resetSimulation = () => {
    const springSeason = SEASONS[0];
    flowersRef.current = buildFlowersForSeason(springSeason);
    setCells(createInitialCells());
    beeRef.current = {
      x: 105,
      y: 230,
      vx: 0,
      vy: 0,
      angle: 0,
      nectar: 0,
      pollen: 0,
      water: 0,
      pollenSpecies: null,
      energy: 100,
      disoriented: 0,
      wingPhase: 0,
    };
    setBeePopulation(45);
    setQueensCount(1);
    setExtraHives([]);
    setBeeNectar(0);
    setBeePollen(0);
    setBeeWater(0);
    setBeePollenSpecies(null);
    setBeeEnergy(100);
    setBeeDisoriented(0);
    setDeliveriesCount(0);
    setWaterDeliveriesCount(0);
    setHarvestedHoney(12);
    setPollinatedTotal(2);
    setSublethalLoad(4);
    setHiveTemp(35.0);
    setWeatherId("sunny");
    setSeasonIdx(0);
    setDayCount(1);
    setDayProgress(18);
    pushMessage("¡Nueva partida! Empieza volando hacia una flor con néctar o polen.");
  };

  const renderWeatherIcon = (icon) => {
    if (icon === "wind") return <Wind className="w-4 h-4 text-sky-700" />;
    if (icon === "rain") return <CloudRain className="w-4 h-4 text-blue-700" />;
    if (icon === "heat") return <Flame className="w-4 h-4 text-orange-600" />;
    return <Sun className="w-4 h-4 text-amber-600" />;
  };

  const missionSteps = [
    {
      num: 1,
      title: "Junta néctar o polen en una flor",
      tip: "Lleva la abeja encima de una flor de colores.",
      done: beeNectar > 0 || beePollen > 0 || deliveriesCount > 0,
    },
    {
      num: 2,
      title: "Vuelve a la colmena a dejarlo",
      tip: "Regresa a la casita marrón de la izquierda.",
      done: deliveriesCount > 0,
    },
    {
      num: 3,
      title: "Poliniza flores de la misma especie",
      tip: "Pasa por flores del mismo tipo con polen para que nazcan frutos.",
      done: pollinatedTotal >= 3,
    },
    {
      num: 4,
      title: "Haz crecer el enjambre hasta que nazca otra reina",
      tip: "Lleva comida y cuida el calor para llegar a 100 abejas y formar otra colmena.",
      done: queensCount >= 2 || extraHives.length >= 1,
    },
  ];

  const currentMission = missionSteps.find((m) => !m.done) || {
    num: 5,
    title: "¡Misión cumplida! Ya tienes otra reina y una nueva colmena",
    tip: "Sigue cuidando las flores en primavera, el agua y las reservas de miel.",
    done: true,
  };

  const tempStatus =
    Math.abs(hiveTemp - 35.0) <= 1.2
      ? { label: "Fresca y bien (35°C)", cls: "text-emerald-700 bg-emerald-50 border-emerald-200" }
      : { label: "Necesita aire o agua", cls: "text-amber-700 bg-amber-50 border-amber-200" };

  return (
    <div className="min-h-screen bg-amber-50/70 text-stone-800 flex flex-col">
      {/* Encabezado */}
      <header className="bg-amber-900 text-amber-50 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="bg-amber-400 text-amber-950 p-2 rounded-xl">
            <Bug className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Red Apícola</h1>
            <p className="text-xs text-amber-200">
              Vuela entre flores, haz miel, haz crecer el enjambre y crea nuevas colmenas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-amber-800/90 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2">
            <span className="font-semibold">
              Día {dayCount} · {currentSeason.name}
            </span>
            <div className="w-16 h-2 bg-amber-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${dayProgress}%` }}
              />
            </div>
          </div>

          <button
            onClick={cycleWeatherManual}
            title="Cambiar clima para probar su efecto"
            className="bg-amber-100 text-amber-900 hover:bg-white px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            {renderWeatherIcon(currentWeather.icon)}
            <span>{currentWeather.name}</span>
            <RefreshCw className="w-3 h-3 opacity-70" />
          </button>

          <div className="bg-amber-800 p-1 rounded-lg flex text-xs">
            <button
              onClick={() => setAudienceMode("kids")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                audienceMode === "kids" ? "bg-amber-400 text-amber-950" : "text-amber-100"
              }`}
            >
              Niños
            </button>
            <button
              onClick={() => setAudienceMode("adults")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                audienceMode === "adults" ? "bg-amber-400 text-amber-950" : "text-amber-100"
              }`}
            >
              Apicultor
            </button>
          </div>

          <button
            onClick={() => setSoundOn((s) => !s)}
            className="bg-amber-800 hover:bg-amber-700 p-2 rounded-lg text-amber-100 transition"
            title={soundOn ? "Silenciar sonidos" : "Activar sonidos"}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={resetSimulation}
            className="bg-amber-800 hover:bg-amber-700 p-2 rounded-lg text-amber-100 transition"
            title="Reiniciar partida"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowNotebook(true)}
            className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition"
          >
            <BookOpen className="w-4 h-4" />
            Cuaderno
          </button>
        </div>
      </header>

      {/* Misión guiada paso a paso */}
      <div className="bg-white border-b border-amber-200 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="bg-amber-100 text-amber-800 p-1.5 rounded-lg shrink-0 mt-0.5">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-amber-800">
                {audienceMode === "kids"
                  ? `Paso ${currentMission.num} de 4 · Tu misión ahora`
                  : `Guía activa · Paso ${currentMission.num} de 4`}
              </div>
              <div className="text-sm font-bold text-stone-900">{currentMission.title}</div>
              <div className="text-xs text-stone-600">{currentMission.tip}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {missionSteps.map((step) => (
              <span
                key={step.num}
                className={`px-2.5 py-1 rounded-full font-semibold flex items-center gap-1 border ${
                  step.done
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : step.num === currentMission.num
                    ? "bg-amber-100 text-amber-950 border-amber-300"
                    : "bg-stone-50 text-stone-500 border-stone-200"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Paso {step.num}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Banner de aviso / guía */}
      <div className="bg-amber-100 border-b border-amber-200 px-4 py-2 text-xs sm:text-sm text-amber-950 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{toast}</span>
        </div>
        <span className="hidden md:inline text-amber-800 font-medium">
          Mover: Flechas del teclado o clic en el mapa
        </span>
      </div>

      {/* Cuerpo principal */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-7xl w-full mx-auto">
        {/* Columna izquierda: Campo y vuelo */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          <div className="bg-white rounded-2xl shadow-sm border border-amber-200/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold">
                  Néctar en abeja: {beeNectar}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-900 font-semibold">
                  Polen: {beePollen}
                  {beePollenSpecies ? ` (${FLOWER_SPECIES[beePollenSpecies].shortName})` : ""}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 font-semibold">
                  Agua: {beeWater}/25
                </span>
                <span className="px-2.5 py-1 rounded-full bg-lime-100 text-lime-900 font-semibold">
                  Energía: {beeEnergy}%
                </span>
                {beeDisoriented > 10 && (
                  <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-semibold animate-pulse">
                    Mareada por humo: {beeDisoriented}%
                  </span>
                )}
              </div>

              <button
                onClick={() => {
                  setBufferStrip((b) => !b);
                  pushMessage(
                    !bufferStrip
                      ? "¡Plantaste flores protectoras! Ayudan a frenar la fumigación del cultivo vecino."
                      : "Quitaste la franja de flores protectoras."
                  );
                }}
                className={`px-3 py-1 rounded-full font-semibold border transition flex items-center gap-1 ${
                  bufferStrip
                    ? "bg-pink-100 text-pink-900 border-pink-300"
                    : "bg-stone-100 text-stone-700 border-stone-300 hover:bg-stone-200"
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                {bufferStrip ? "Flores protectoras puestas" : "Poner flores protectoras"}
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-stone-200">
              <canvas
                ref={canvasRef}
                width={760}
                height={430}
                onClick={handleCanvasClick}
                className="w-full h-auto block cursor-crosshair"
              />
            </div>

            {/* Leyenda de especies y clima */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-stone-50 rounded-xl p-2.5 border border-stone-200/70">
                <p className="font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Flower2 className="w-3.5 h-3.5 text-amber-600" />
                  Flores en {currentSeason.name} ({flowersRef.current.length} activas):
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.values(FLOWER_SPECIES).map((sp) => (
                    <span
                      key={sp.id}
                      className="inline-flex items-center gap-1.5 bg-white px-2 py-1 rounded-md border border-stone-200"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: sp.center }}
                      />
                      {sp.shortName} → {sp.fruitLabel}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-stone-50 rounded-xl p-2.5 border border-stone-200/70">
                <p className="font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  {renderWeatherIcon(currentWeather.icon)}
                  Cómo afecta el clima ({currentWeather.name}):
                </p>
                <p className="text-stone-600 leading-snug">{currentWeather.desc}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Columna derecha: Simulador del panal y decisiones */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          {/* Indicadores clave */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Abejas enjambre</span>
                <Users className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xl font-bold text-amber-900 mt-0.5">{beePopulation}/100</div>
              <div className="text-[10px] text-stone-500 mt-0.5">Al llegar a 100 nace reina</div>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Reinas y colmenas</span>
                <Crown className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-xl font-bold text-amber-900 mt-0.5">
                {queensCount} reina{queensCount > 1 ? "s" : ""} · {1 + extraHives.length} col.
              </div>
              <div className="text-[10px] text-emerald-700 font-medium mt-0.5 flex items-center gap-1">
                <Home className="w-3 h-3" /> Enjambrazón activa
              </div>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Miel cosechada</span>
                <Award className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-xl font-bold text-amber-900 mt-0.5">{harvestedHoney} kg</div>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Flores ayudadas</span>
                <Flower2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-bold text-emerald-800 mt-0.5">{pollinatedTotal}</div>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Calor colmena</span>
                <Thermometer className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-lg font-bold text-stone-900 mt-0.5">{hiveTemp} °C</div>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${tempStatus.cls}`}
              >
                {tempStatus.label}
              </span>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-sm">
              <div className="text-xs text-stone-500 flex items-center justify-between">
                <span>Restos químicos</span>
                <ShieldAlert className="w-4 h-4 text-red-500" />
              </div>
              <div className="text-xl font-bold text-stone-900 mt-0.5">{sublethalLoad}%</div>
              <div className="w-full h-1.5 bg-stone-100 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-all"
                  style={{ width: `${Math.min(100, sublethalLoad)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Celdas del panal */}
          <div className="bg-white rounded-2xl shadow-sm border border-amber-200/80 p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="font-bold text-sm text-stone-800">Interior del Panal</h2>
                <p className="text-xs text-stone-500">
                  {audienceMode === "kids"
                    ? "Aquí guardan comida, cuidan abejitas bebé y tapas la miel lista."
                    : "Maduración de néctar a miel operculada y equilibrio de reservas."}
                </p>
              </div>
              <button
                onClick={harvestCappedHoney}
                className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition shrink-0"
              >
                Cosechar miel
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1.5 bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60">
              {cells.map((cell) => {
                let bg = "bg-stone-100 border-stone-300";
                let label = "Vacía";
                if (cell.type === "brood") {
                  bg = "bg-amber-200 border-amber-400";
                  label = "Cría";
                } else if (cell.type === "pollen") {
                  bg = "bg-yellow-300 border-yellow-500";
                  label = "Polen";
                } else if (cell.type === "nectar") {
                  bg = "bg-amber-100 border-amber-300";
                  label = `${Math.round(cell.fill)}%`;
                } else if (cell.type === "honey") {
                  bg = "bg-amber-500 border-amber-700 text-white";
                  label = "Miel";
                }

                return (
                  <div
                    key={cell.id}
                    title={`Celda ${cell.id + 1}: ${label}`}
                    className={`h-10 rounded-lg border flex flex-col items-center justify-center text-[10px] font-bold select-none ${bg}`}
                  >
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Roles de obreras */}
          <div className="bg-white rounded-2xl shadow-sm border border-amber-200/80 p-3.5">
            <h2 className="font-bold text-sm text-stone-800 mb-2 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-600" />
              {audienceMode === "kids"
                ? "¿Qué hacen las abejas obreras? (100%)"
                : "Tareas de las Obreras (100%)"}
            </h2>

            <div className="space-y-2 text-xs">
              {[
                {
                  key: "foragers",
                  name: "Recolectoras",
                  desc: "Salen al campo a buscar néctar, polen y agua.",
                  val: workers.foragers,
                },
                {
                  key: "ventilators",
                  name: "Abanicadoras",
                  desc: "Mueven sus alas para refrescar y espesar la miel.",
                  val: workers.ventilators,
                },
                {
                  key: "nurses",
                  name: "Cuidadoras",
                  desc: "Alimentan y cuidan a las abejitas bebé para que crezca el enjambre.",
                  val: workers.nurses,
                },
              ].map((role) => (
                <div
                  key={role.key}
                  className="flex items-center justify-between bg-stone-50 px-3 py-2 rounded-xl border border-stone-200/70"
                >
                  <div>
                    <div className="font-semibold text-stone-800">
                      {role.name}: <span className="text-amber-700">{role.val}%</span>
                    </div>
                    <div className="text-[11px] text-stone-500">{role.desc}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => adjustRole(role.key, -5)}
                      className="w-6 h-6 rounded-md bg-white border border-stone-300 font-bold hover:bg-stone-100"
                    >
                      -
                    </button>
                    <button
                      onClick={() => adjustRole(role.key, 5)}
                      className="w-6 h-6 rounded-md bg-white border border-stone-300 font-bold hover:bg-stone-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {audienceMode === "adults" && (
              <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-1">
                <p className="font-semibold">Lectura técnica del estado actual:</p>
                <p>
                  • Multiplicador estacional de néctar: <strong>{currentSeason.nectarMult}x</strong>
                </p>
                <p>
                  • Deriva química efectiva por viento/franja:{" "}
                  <strong>
                    {Math.round(currentWeather.driftMult * (bufferStrip ? 0.45 : 1.0) * 100)}%
                  </strong>
                </p>
                <p>
                  • Umbral de enjambrazón: <strong>100 abejas</strong> con cría a ~35 °C genera una
                  nueva reina y abre una colmena secundaria.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Modal Cuaderno de la Colmena */}
      {showNotebook && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-xl border border-amber-200">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-700" />
                <h3 className="font-bold text-base text-stone-900">Cuaderno de la Colmena</h3>
              </div>
              <button
                onClick={() => setShowNotebook(false)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200"
              >
                Cerrar
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 my-3 text-xs">
              {[
                { id: "life", label: "Vida y reinas" },
                { id: "honey", label: "Cómo hacen miel" },
                { id: "pollination", label: "Polinización" },
                { id: "weather", label: "Estaciones y clima" },
                { id: "pesticides", label: "Plaguicidas" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveNoteTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                    activeNoteTab === tab.id
                      ? "bg-amber-500 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-sm text-stone-700 leading-relaxed bg-amber-50/60 p-4 rounded-xl border border-amber-200/70">
              {activeNoteTab === "life" && (
                <p>
                  Cuando el enjambre crece mucho y hay buena comida y calor, nace una{" "}
                  <strong>nueva reina</strong>. Parte de las abejas viajan con ella para armar una{" "}
                  <strong>nueva colmena</strong> en el campo.
                </p>
              )}
              {activeNoteTab === "honey" && (
                <p>
                  Las abejas toman el líquido dulce de las flores (néctar), lo trabajan en la
                  colmena y mueven el aire para que espese. Cuando está lista, la tapan con cera:
                  ¡eso es la miel!
                </p>
              )}
              {activeNoteTab === "pollination" && (
                <p>
                  Cuando la abeja vuela de una flor a otra del mismo tipo, lleva polen en su cuerpo.
                  Así las plantas pueden formar semillas y frutos como naranjas o cápsulas.
                </p>
              )}
              {activeNoteTab === "weather" && (
                <p>
                  En <strong>Primavera</strong> aparecen más flores y hay más néctar. Con viento
                  cuesta más volar, con lluvia se lavan restos pero cansa más, y con calor hace
                  falta agua y aire para mantener unos <strong>35 °C</strong>.
                </p>
              )}
              {activeNoteTab === "pesticides" && (
                <p>
                  Los productos químicos de los cultivos pueden marear o cansar a las abejas. Plantar
                  flores protectoras alrededor ayuda a frenar parte de ese avance.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
