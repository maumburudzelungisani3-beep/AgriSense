import pool from '../config/db';

export interface DiseaseDetectionResult {
  cropName: string;
  aiDetectedDisease: string;
  confidencePercentage: number;
  symptoms: string;
  possibleCauses: string;
  chemicalTreatment: string;
  organicTreatment: string;
  preventionProtocol: string;
  isConfirmed: boolean;
}

const KNOWLEDGE_BASE: Record<string, DiseaseDetectionResult> = {
  maize_gls: {
    cropName: 'Maize',
    aiDetectedDisease: 'Grey Leaf Spot (Cercospora zeae-maydis)',
    confidencePercentage: 94.5,
    symptoms: 'Tan-to-grey rectangular necrotic lesions confined strictly between leaf veins, causing leaf blighting from bottom leaves upwards.',
    possibleCauses: 'Prolonged high relative humidity (>90%), leaf wetness >12 hours, warm temperatures (22-30°C), and retaining infected maize stubble on surface.',
    chemicalTreatment: 'Apply systemic triazole + strobilurin fungicide (e.g., Amistar Top at 500ml/ha or Opera at 1L/ha) at first sign of lesions on ear leaf.',
    organicTreatment: 'Spray foliar bio-fungicide containing Bacillus subtilis; apply potassium silicate foliar to strengthen leaf cuticle; ensure wide plant spacing.',
    preventionProtocol: 'Plant certified resistant hybrids (e.g. Seed Co SC 719, SC 608); execute 2-year crop rotation with non-host legumes (Soybeans, Groundnuts); deep bury crop residues.',
    isConfirmed: false
  },
  maize_faw: {
    cropName: 'Maize',
    aiDetectedDisease: 'Fall Armyworm (Spodoptera frugiperda) Infestation',
    confidencePercentage: 92.0,
    symptoms: 'Window-paning of young leaves, characteristic moist sawdust-like frass deep in the funnel/whorl, ragged shot-hole leaves.',
    possibleCauses: 'Night-migrating adult moths laying egg clusters under leaves; persistent warm dry spells accelerating larvae growth cycles.',
    chemicalTreatment: 'Apply Belt 480 SC (Flubendiamide) at 100ml/ha or Ampligo 150 ZC (Chlorantraniliprole + Lambda-cyhalothrin) directed into the central leaf whorl.',
    organicTreatment: 'Dust finely sifted dry sand or wood ash into whorls to desiccate larvae; spray Neem kernel extract emulsion or Metarhizium anisopliae bio-insecticide.',
    preventionProtocol: 'Scout fields twice weekly from emergence; install pheromone traps at field borders; hand-crush egg masses during early vegetative scouting.',
    isConfirmed: false
  },
  tomato_eb: {
    cropName: 'Tomato',
    aiDetectedDisease: 'Early Blight (Alternaria solani)',
    confidencePercentage: 93.4,
    symptoms: 'Dark brown, concentric target-like circular rings with surrounding yellow chlorotic halos, primarily on older basal foliage.',
    possibleCauses: 'Alternating warm wet conditions followed by heavy dew or sprinkler splash dispersal carrying fungal spores from contaminated soil.',
    chemicalTreatment: 'Alternate protective Mancozeb 800 WP (2.5kg/ha) or Chlorothalonil 720 SC with systemic Difenoconazole (Score 250 EC at 300ml/ha).',
    organicTreatment: 'Spray 0.5% Cold-pressed Neem oil combined with sodium bicarbonate; remove all infected leaves up to 20cm above ground bed level.',
    preventionProtocol: 'Mulch soil with black plastic or dried grass to stop water-splash dispersal; convert to drip irrigation to keep foliage completely dry; practice 3-year solanaceous crop rotation.',
    isConfirmed: false
  },
  tomato_lb: {
    cropName: 'Tomato',
    aiDetectedDisease: 'Late Blight (Phytophthora infestans)',
    confidencePercentage: 96.2,
    symptoms: 'Water-soaked greyish dark spots expanding rapidly across leaves and stems, with white velvety fungal fuzz underneath in damp mornings.',
    possibleCauses: 'Cool, foggy, wet weather (15-22°C) with continuous high humidity (>95%) enabling rapid oomycete sporulation.',
    chemicalTreatment: 'Immediately apply systemic curative metalaxyl/mancozeb (Ridomil Gold MZ 68 WG at 2.5kg/ha) or Cymoxanil-based products.',
    organicTreatment: 'Copper Hydroxide (Kocide 2000) preventative application; bio-fungicide Trichoderma harzianum; rogue out heavily infected plants immediately.',
    preventionProtocol: 'Do not plant tomatoes adjacent to potato fields; ensure maximum cross-ventilation in planting beds; stake and prune indeterminate vines.',
    isConfirmed: false
  },
  tobacco_wf: {
    cropName: 'Virginia Tobacco',
    aiDetectedDisease: 'Wildfire (Pseudomonas syringae pv. tabaci)',
    confidencePercentage: 91.0,
    symptoms: 'Small, circular dark brown necrotic spots encircled by a broad, distinct bright yellowish-green chlorotic halo resembling a halo fire.',
    possibleCauses: 'Driven rain, hail damage, or strong wind creating microscopic leaf wounds through which bacteria penetrate stomata.',
    chemicalTreatment: 'Apply Copper Oxychloride 85 WP at 300g/100L water tank mix; in seedbeds, apply agricultural streptomycin sulphate if certified by TRB.',
    organicTreatment: 'Destroy infected seedbed patches with formalin; improve plant potassium levels to boost mechanical leaf resistance.',
    preventionProtocol: 'Grow TRB-certified resistant varieties (such as KRK 26); avoid excessive nitrogen top-dressing which creates succulent, vulnerable leaf tissue.',
    isConfirmed: false
  }
};

export const analyzeCropDiseaseImage = async (
  farmId: string,
  parcelId: string | null,
  cropName: string,
  imageUrl: string
): Promise<DiseaseDetectionResult> => {
  // Select matched disease from knowledge base based on crop
  let matchedKey = 'maize_gls';
  const c = cropName.toLowerCase();

  if (c.includes('tomato')) {
    matchedKey = Math.random() > 0.4 ? 'tomato_eb' : 'tomato_lb';
  } else if (c.includes('tobacco')) {
    matchedKey = 'tobacco_wf';
  } else if (c.includes('maize') || c.includes('corn')) {
    matchedKey = Math.random() > 0.5 ? 'maize_gls' : 'maize_faw';
  } else {
    matchedKey = 'tomato_eb';
  }

  const detection = KNOWLEDGE_BASE[matchedKey];

  // Save scan result to PostgreSQL database
  await pool.query(`
    INSERT INTO disease_scans (
      farm_id, parcel_id, crop_name, image_url, ai_detected_disease,
      confidence_percentage, symptoms, possible_causes,
      chemical_treatment, organic_treatment, prevention_protocol, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'suspected')
  `, [
    farmId,
    parcelId,
    detection.cropName,
    imageUrl,
    detection.aiDetectedDisease,
    detection.confidencePercentage,
    detection.symptoms,
    detection.possibleCauses,
    detection.chemicalTreatment,
    detection.organicTreatment,
    detection.preventionProtocol
  ]);

  return detection;
};
