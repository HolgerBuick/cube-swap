// Named parts inside a picture (body models, the cell, CT and MRI scans): what they are called, where they lie, which text of the
// Konsole is about them. A grid of numbers over the finished cube says which part is where (0 = none, 1.. = place in the list).
// This is the one list of all parts: tools/from_humanmed.py, tools/label_ct.py and tools/links.js read it. After a change: node tools/links.js
// The cubes carry their home place with them (attribute aUVW), so a part stays marked wherever its pieces are.
import * as THREE from '../vendor/three.module.min.js';
import { SIZE, SP, GRID } from './consts.js';
import { cutLook } from './motifs.js';
import { BODIES } from './bodies.js';
import { uMark } from './markcolour.js';

const part = (key, name, bk, color) => ({key, name, bk, color});
const N = 'nervous-system/', S = 'skin-and-senses/', R = 'respiratory-system/', U = 'urinary-system/';
// the head scans: same order as in tools/make_labels.py (the colours of these are only used for the buttons)
const HEAD = [
  part('cerebrum', 'Cerebrum', N+'cerebrum', [.86,.55,.55]), part('cerebellum', 'Cerebellum', N+'cerebellum', [.65,.5,.85]),
  part('brainstem', 'Brainstem', N+'brainstem', [.8,.85,.6]), part('corpus_callosum', 'Corpus callosum', N+'corpus_callosum', [.95,.95,.95]),
  part('thalamus', 'Thalamus', N+'thalamus', [.45,.8,.65]), part('basal_ganglia', 'Basal ganglia', N+'basal_ganglia', [.4,.65,.9]),
  part('hippocampus', 'Hippocampus', N+'hippocampal_formation', [.95,.7,.3]), part('lateral_ventricles', 'Lateral ventricles', N+'lateral_ventricles', [.35,.75,.95]),
  part('third_ventricle', 'Third ventricle', N+'third_ventricle', [.3,.55,.95]), part('fourth_ventricle', 'Fourth ventricle', N+'fourth_ventricle', [.55,.45,.95]),
  part('eye', 'Eye', S+'eye', [.45,.85,.4])];
const C = 'cardiovascular-system/', K = 'skeletal-system/', M = 'muscular-system/', D = 'digestive-system/', I = 'immune-system/', E = 'endocrine-system/', Z = 'cell-biology/';
const BELLY = [part('liver', 'Liver', D+'liver', [.62,.24,.2]), part('gallbladder', 'Gallbladder', D+'gallbladder', [.35,.7,.35]), part('stomach', 'Stomach', D+'stomach', [.95,.65,.6]), part('oesophagus', 'Oesophagus', D+'oesophagus', [.9,.6,.55]),
  part('duodenum', 'Duodenum', D+'duodenum', [.95,.8,.4]), part('small_intestine', 'Small intestine', D+'small_intestine', [.96,.72,.66]), part('large_intestine', 'Large intestine', D+'large_intestine', [.72,.5,.42]), part('pancreas', 'Pancreas', D+'pancreas_group', [.98,.85,.55]),
  part('spleen', 'Spleen', I+'spleen', [.55,.3,.55]), part('kidney', 'Kidney', U+'kidney', [.7,.3,.25]), part('adrenal', 'Adrenal gland', E+'adrenal_gland', [.93,.66,.25])];
const BONE = [.93,.88,.76], DISC = [.45,.75,.9];
export const PARTS = {
  // a generated picture: the numbers are set in generateCell (js/scenes4.js); its colours change, so the list shows none
  cell:[part('membrane', 'Cell membrane', Z+'plasma_membrane'), part('nucleus', 'Nucleus', Z+'nucleus'), part('er', 'Endoplasmic reticulum', Z+'endoplasmic_reticulum'), part('nucleolus', 'Nucleolus', Z+'nucleolus'), part('dna', 'DNA', Z+'dna'),
    part('mitochondrion', 'Mitochondrion', Z+'mitochondrion'), part('golgi', 'Golgi apparatus', Z+'golgi_apparatus'), part('vesicle', 'Vesicles', Z+'secretory_vesicle'), part('ribosome', 'Ribosomes', Z+'ribosome'),
    part('cytoskeleton', 'Cytoskeleton', Z+'cytoskeleton'), part('proteins', 'Membrane proteins', Z+'membrane_proteins'), part('red_blood_cell', 'Red blood cell', Z+'red_blood_cell'), part('bacterium', 'Bacterium', Z+'prokaryote')],
  // surfaces from HumanMed (built by tools/from_humanmed.py out of this list); the colours are those of the model
  lungs:[part('right_upper_lobe', 'Right upper lobe', R+'right_upper_lobe', [.93,.62,.62]), part('right_middle_lobe', 'Right middle lobe', R+'right_middle_lobe', [.95,.74,.5]),
    part('right_lower_lobe', 'Right lower lobe', R+'right_lower_lobe', [.82,.46,.55]), part('left_upper_lobe', 'Left upper lobe', R+'left_upper_lobe', [.86,.6,.74]),
    part('left_lower_lobe', 'Left lower lobe', R+'left_lower_lobe', [.68,.45,.66]), part('trachea', 'Trachea', R+'trachea', [.8,.88,.95]), part('bronchi', 'Bronchi', R+'lobar_bronchi', [.62,.8,.95])],
  kidneys:[part('kidney', 'Kidney', U+'kidney', [.7,.3,.25]), part('renal_pelvis', 'Renal pelvis', U+'renal_pelvis', [.95,.85,.5]), part('ureter', 'Ureter', U+'ureter', [.92,.78,.38]),
    part('adrenal', 'Adrenal gland', 'endocrine-system/adrenal_gland', [.93,.66,.25]), part('renal_artery', 'Renal artery', 'cardiovascular-system/renal_artery', [.9,.16,.16]),
    part('renal_vein', 'Renal vein', 'cardiovascular-system/renal_veins', [.22,.38,.88])],
  eye:[part('cornea', 'Cornea', S+'cornea', [.7,.9,1]), part('iris', 'Iris', S+'iris', [.25,.5,.62]), part('lens', 'Lens', S+'lens', [.98,.92,.55]),
    part('sclera', 'Sclera', S+'sclera', [.93,.91,.87]), part('retina', 'Retina', N+'retina', [.95,.55,.3]), part('optic_nerve', 'Optic nerve', S+'optic_nerve', [.95,.85,.45]),
    part('eye_muscles', 'Eye muscles', 'muscular-system/extraocular_muscles', [.75,.3,.3])],
  mrihead:HEAD,
  mrit2:HEAD,                                                         // the same person as mrihead, on the same grid
  mni:HEAD.filter(p => p.key !== 'eye'),                              // the template brain has no eyes (the last number)
  heartparts:[part('right_atrium', 'Right atrium', C+'right_atrium', [.5,.55,.88]), part('left_atrium', 'Left atrium', C+'left_atrium', [.95,.6,.55]),
    part('right_ventricle', 'Right ventricle', C+'right_ventricle', [.62,.42,.72]), part('left_ventricle', 'Left ventricle', C+'left_ventricle', [.8,.25,.27]),
    part('aorta', 'Aorta', C+'aorta', [.95,.2,.15]), part('pulmonary_trunk', 'Pulmonary trunk', C+'pulmonary_trunk', [.25,.45,.95]),
    part('pulmonary_veins', 'Pulmonary veins', C+'pulmonary_veins', [.98,.5,.4]), part('superior_vena_cava', 'Superior vena cava', C+'superior_vena_cava', [.3,.6,.9]),
    part('inferior_vena_cava', 'Inferior vena cava', C+'inferior_vena_cava', [.2,.4,.75]), part('coronary_vessels', 'Coronary arteries', C+'coronary_vessels', [1,.75,.25]),
    part('coronary_sinus', 'Veins of the heart wall', C+'coronary_sinus', [.35,.8,.85]), part('valves', 'Semilunar valves', C+'semilunar_valves', [.95,.95,.85])],
  brainparts:[part('frontal_lobe', 'Frontal lobe', N+'frontal_lobe', [.93,.6,.55]), part('parietal_lobe', 'Parietal lobe', N+'parietal_lobe', [.95,.82,.45]),
    part('temporal_lobe', 'Temporal lobe', N+'temporal_lobe', [.55,.8,.55]), part('occipital_lobe', 'Occipital lobe', N+'occipital_lobe', [.5,.65,.92]),
    part('insula', 'Insula', N+'insular_cortex', [.8,.5,.85]), part('cingulate_gyrus', 'Cingulate gyrus', N+'cingulate_gyrus', [.95,.55,.78]),
    part('corpus_callosum', 'Corpus callosum', N+'corpus_callosum', [.95,.95,.92]), part('fornix', 'Fornix', N+'fornix', [.98,.85,.6]),
    part('thalamus', 'Thalamus', N+'thalamus', [.45,.8,.65]), part('basal_ganglia', 'Basal ganglia', N+'basal_ganglia', [.4,.65,.9]),
    part('hippocampus', 'Hippocampus', N+'hippocampal_formation', [.95,.7,.3]), part('amygdala', 'Amygdala', N+'amygdala', [.95,.4,.35]),
    part('lateral_ventricles', 'Lateral ventricles', N+'lateral_ventricles', [.35,.75,.95]), part('hypothalamus', 'Hypothalamus', N+'hypothalamus', [.85,.75,.3]),
    part('pituitary', 'Pituitary gland', E+'pituitary', [.9,.45,.6]), part('midbrain', 'Midbrain', N+'midbrain', [.8,.85,.6]), part('pons', 'Pons', N+'pons', [.75,.7,.5]),
    part('medulla', 'Medulla oblongata', N+'medulla', [.65,.6,.45]), part('cerebellum', 'Cerebellum', N+'cerebellum', [.65,.5,.85])],
  skullparts:[part('frontal_bone', 'Frontal bone', K+'frontal_bone', [.95,.8,.55]), part('parietal_bone', 'Parietal bone', K+'parietal_bone', [.6,.78,.92]),
    part('temporal_bone', 'Temporal bone', K+'temporal_bone', [.7,.88,.6]), part('occipital_bone', 'Occipital bone', K+'occipital_bone', [.88,.62,.62]),
    part('sphenoid_bone', 'Sphenoid bone', K+'sphenoid_bone', [.95,.65,.35]), part('ethmoid_bone', 'Ethmoid bone', K+'ethmoid_bone', [.5,.75,.7]),
    part('zygomatic_bone', 'Cheekbone', K+'zygomatic_bone', [.92,.6,.8]), part('maxilla', 'Upper jaw', K+'maxilla', [.72,.65,.9]),
    part('nasal_bone', 'Nasal bone', K+'nasal_bone', [.95,.9,.4]), part('lacrimal_bone', 'Lacrimal bone', K+'lacrimal_bone', [.4,.7,.9]),
    part('vomer', 'Vomer', K+'vomer', [.85,.45,.4]), part('palatine_bone', 'Palatine bone', K+'palatine_bone', [.6,.5,.75]),
    part('nasal_concha', 'Inferior nasal concha', K+'inferior_nasal_concha', [.45,.8,.55]), part('mandible', 'Lower jaw', K+'mandible', [.85,.75,.62]),
    part('teeth', 'Teeth', D+'teeth', [.98,.97,.92])],
  digestion:[part('oesophagus', 'Oesophagus', D+'oesophagus', [.9,.6,.55]), part('stomach', 'Stomach', D+'stomach', [.95,.65,.6]), part('duodenum', 'Duodenum', D+'duodenum', [.95,.8,.4]),
    part('small_intestine', 'Small intestine', D+'small_intestine', [.96,.72,.66]), part('ascending_colon', 'Ascending colon', D+'ascending_colon', [.8,.6,.45]),
    part('transverse_colon', 'Transverse colon', D+'transverse_colon', [.72,.5,.42]), part('descending_colon', 'Descending colon', D+'descending_colon', [.62,.42,.4]),
    part('sigmoid_colon', 'Sigmoid colon', D+'sigmoid_colon', [.75,.42,.5]), part('appendix', 'Appendix', D+'appendix', [.95,.45,.3]),
    part('liver', 'Liver', D+'liver', [.62,.24,.2]), part('gallbladder', 'Gallbladder', D+'gallbladder', [.35,.7,.35]), part('pancreas', 'Pancreas', D+'pancreas_group', [.98,.85,.55]),
    part('spleen', 'Spleen', I+'spleen', [.55,.3,.55])],
  ribcage:[part('ribs', 'Ribs', K+'ribs', BONE), part('costal_cartilage', 'Costal cartilage', K+'costal_cartilage', DISC), part('sternum', 'Breastbone', K+'sternum', [.95,.7,.45]),
    part('thoracic_vertebrae', 'Thoracic vertebrae', K+'thoracic_vertebrae', [.75,.82,.6]), part('clavicle', 'Collarbone', K+'clavicle', [.92,.6,.6]),
    part('scapula', 'Shoulder blade', K+'scapula', [.72,.65,.9]), part('diaphragm', 'Diaphragm', M+'diaphragm', [.75,.3,.3])],
  shoulder:[part('scapula', 'Shoulder blade', K+'scapula', BONE), part('clavicle', 'Collarbone', K+'clavicle', [.95,.75,.5]), part('humerus', 'Upper arm bone', K+'humerus', [.85,.8,.7]),
    part('supraspinatus', 'Supraspinatus', M+'supraspinatus', [.95,.6,.3]), part('infraspinatus', 'Infraspinatus', M+'infraspinatus', [.85,.35,.35]),
    part('subscapularis', 'Subscapularis', M+'subscapularis', [.7,.4,.7]), part('teres_minor', 'Teres minor', M+'teres_minor', [.95,.5,.6]), part('teres_major', 'Teres major', M+'teres_major', [.6,.3,.45]),
    part('biceps', 'Biceps', M+'biceps_brachii', [.75,.25,.25]), part('triceps', 'Triceps', M+'triceps_brachii', [.65,.4,.3]), part('coracobrachialis', 'Coracobrachialis', M+'coracobrachialis', [.9,.7,.5]),
    part('ligaments', 'Ligaments of the shoulder joint', K+'glenohumeral_joint', [.55,.8,.95])],
  hands:[part('radius', 'Radius', K+'radius', [.8,.85,.65]), part('ulna', 'Ulna', K+'ulna', [.65,.75,.88]), part('scaphoid', 'Scaphoid', K+'scaphoid', [.95,.55,.5]),
    part('lunate', 'Lunate', K+'lunate', [.98,.85,.4]), part('triquetrum', 'Triquetrum', K+'triquetrum', [.5,.8,.55]), part('pisiform', 'Pisiform', K+'pisiform', [.9,.5,.8]),
    part('trapezium', 'Trapezium', K+'trapezium', [.4,.7,.95]), part('trapezoid', 'Trapezoid', K+'trapezoid', [.95,.65,.3]), part('capitate', 'Capitate', K+'capitate', [.65,.5,.88]),
    part('hamate', 'Hamate', K+'hamate', [.45,.8,.8]), part('metacarpals', 'Metacarpal bones', K+'metacarpals', BONE), part('phalanges', 'Finger bones', K+'hand_phalanges', [.95,.78,.65])],
  knee:[part('femur', 'Thigh bone', K+'femur', BONE), part('tibia', 'Shin bone', K+'tibia', [.88,.8,.66]), part('fibula', 'Fibula', K+'fibula', [.75,.8,.62]),
    part('patella', 'Kneecap', K+'patella', [.95,.72,.45]), part('acl', 'Anterior cruciate ligament', K+'acl', [.95,.35,.3]), part('pcl', 'Posterior cruciate ligament', K+'pcl', [.35,.55,.95]),
    part('mcl', 'Inner collateral ligament', K+'mcl', [.4,.8,.6]), part('lcl', 'Outer collateral ligament', K+'lcl', [.85,.5,.85]),
    part('medial_meniscus', 'Inner meniscus', K+'medial_meniscus', [.3,.8,.9]), part('lateral_meniscus', 'Outer meniscus', K+'lateral_meniscus', [.98,.85,.3])],
  feet:[part('tibia', 'Shin bone', K+'tibia', [.88,.8,.66]), part('fibula', 'Fibula', K+'fibula', [.75,.8,.62]), part('talus', 'Talus', K+'talus', [.95,.6,.45]),
    part('calcaneus', 'Heel bone', K+'calcaneus', [.6,.78,.92]), part('navicular', 'Navicular', K+'navicular', [.95,.85,.4]), part('cuboid', 'Cuboid', K+'cuboid', [.55,.82,.6]),
    part('cuneiforms', 'Cuneiform bones', K+'cuneiforms', [.72,.6,.9]), part('metatarsals', 'Metatarsal bones', K+'metatarsals', BONE), part('phalanges', 'Toe bones', K+'foot_phalanges', [.95,.75,.68]),
    part('achilles_tendon', 'Achilles tendon', M+'achilles_tendon', [.95,.95,.95]), part('plantar_aponeurosis', 'Plantar aponeurosis', M+'plantar_aponeurosis', [.5,.75,.85])],
  pelvis:[part('hip_bone', 'Hip bone', K+'hip_bone', BONE), part('sacrum', 'Sacrum', K+'sacrum', [.95,.72,.5]), part('coccyx', 'Tailbone', K+'coccyx', [.9,.45,.4]),
    part('pubic_symphysis', 'Pubic symphysis', K+'pubic_symphysis', DISC), part('femur', 'Thigh bone', K+'femur', [.78,.82,.65]), part('bladder', 'Bladder', U+'bladder', [.95,.85,.4]),
    part('sigmoid_colon', 'Sigmoid colon', D+'sigmoid_colon', [.8,.5,.5]), part('levator_ani', 'Pelvic floor (levator ani)', M+'levator_ani', [.75,.28,.3]), part('piriformis', 'Piriformis', M+'piriformis', [.85,.45,.6]),
    part('sacroiliac_joint', 'Ligaments of the sacroiliac joint', K+'sacroiliac_joint', [.6,.85,.75])],
  neckspine:[part('atlas', 'Atlas', K+'atlas', [.95,.6,.45]), part('axis', 'Axis', K+'axis', [.6,.8,.55]), part('cervical_vertebrae', 'Cervical vertebrae', K+'cervical_vertebrae', BONE),
    part('intervertebral_disc', 'Intervertebral discs', K+'intervertebral_disc', DISC), part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]),
    part('vertebral_artery', 'Vertebral artery', C+'vertebral_artery', [.9,.16,.16]), part('hyoid_bone', 'Hyoid bone', K+'hyoid_bone', [.8,.7,.9]), part('occipital_bone', 'Occipital bone', K+'occipital_bone', [.85,.75,.68]),
    part('longus_colli', 'Longus colli', M+'longus_colli', [.75,.3,.3]), part('suboccipital_muscles', 'Short neck muscles', M+'suboccipital_muscles', [.88,.45,.5])],
  face:[part('occipitofrontalis', 'Forehead muscle (occipitofrontalis)', M+'occipitofrontalis', [.85,.4,.35]), part('orbicularis_oculi', 'Ring muscle of the eye', M+'orbicularis_oculi', [.95,.6,.45]),
    part('orbicularis_oris', 'Ring muscle of the mouth', M+'orbicularis_oris', [.95,.45,.5]), part('nasalis', 'Nasalis', M+'nasalis', [.95,.75,.6]), part('zygomaticus_major', 'Laughing muscle (zygomaticus major)', M+'zygomaticus_major', [.98,.8,.35]),
    part('levator_labii', 'Upper lip lifter', M+'levator_labii', [.7,.45,.75]), part('depressor_anguli', 'Mouth corner depressor', M+'depressor_anguli_oris', [.5,.6,.85]), part('buccinator', 'Cheek muscle (buccinator)', M+'buccinator', [.6,.8,.6]),
    part('masseter', 'Chewing muscle (masseter)', M+'masseter', [.75,.22,.25]), part('temporalis', 'Temple muscle (temporalis)', M+'temporalis', [.68,.3,.4]), part('digastric', 'Digastric', M+'digastric', [.45,.75,.75]),
    part('sternocleidomastoid', 'Head turner (sternocleidomastoid)', M+'sternocleidomastoid', [.82,.32,.28]), part('skull', 'Skull', K+'skull', BONE)],
  // CT scans, named with TotalSegmentator (tools/label_ct.py): only what is large enough to be hit with a finger
  ctabdomen:[part('heart', 'Heart', C+'heart', [.85,.25,.28]), part('aorta', 'Aorta', C+'aorta', [.95,.2,.15]), part('superior_vena_cava', 'Superior vena cava', C+'superior_vena_cava', [.3,.6,.9]),
    part('inferior_vena_cava', 'Inferior vena cava', C+'inferior_vena_cava', [.2,.4,.75]), part('pulmonary_veins', 'Pulmonary veins', C+'pulmonary_veins', [.98,.5,.4]),
    part('right_upper_lobe', 'Right upper lobe', R+'right_upper_lobe', [.93,.62,.62]), part('right_middle_lobe', 'Right middle lobe', R+'right_middle_lobe', [.95,.74,.5]), part('right_lower_lobe', 'Right lower lobe', R+'right_lower_lobe', [.82,.46,.55]),
    part('left_upper_lobe', 'Left upper lobe', R+'left_upper_lobe', [.86,.6,.74]), part('left_lower_lobe', 'Left lower lobe', R+'left_lower_lobe', [.68,.45,.66]), part('trachea', 'Trachea', R+'trachea', [.8,.88,.95]),
    ...BELLY, part('thoracic_vertebrae', 'Thoracic vertebrae', K+'thoracic_vertebrae', [.75,.82,.6]), part('lumbar_vertebrae', 'Lumbar vertebrae', K+'lumbar_vertebrae', [.6,.75,.85]), part('ribs', 'Ribs', K+'ribs', BONE),
    part('sternum', 'Breastbone', K+'sternum', [.95,.7,.45]), part('costal_cartilage', 'Costal cartilage', K+'costal_cartilage', DISC), part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]), part('erector_spinae', 'Back muscles', M+'erector_spinae', [.7,.35,.35])],
  ctbelly:[...BELLY, part('bladder', 'Bladder', U+'bladder', [.95,.85,.4]), part('prostate', 'Prostate', 'reproductive-system/prostate', [.6,.75,.95]),
    part('aorta', 'Aorta', C+'aorta', [.95,.2,.15]), part('inferior_vena_cava', 'Inferior vena cava', C+'inferior_vena_cava', [.2,.4,.75]), part('portal_vein', 'Portal vein', C+'hepatic_portal_vein', [.5,.45,.9]),
    part('iliac_artery', 'Iliac artery', C+'common_iliac_artery', [.98,.45,.3]), part('iliac_vein', 'Iliac vein', C+'common_iliac_vein', [.35,.6,.95]),
    part('thoracic_vertebrae', 'Thoracic vertebrae', K+'thoracic_vertebrae', [.75,.82,.6]), part('lumbar_vertebrae', 'Lumbar vertebrae', K+'lumbar_vertebrae', [.6,.75,.85]), part('sacrum', 'Sacrum', K+'sacrum', [.95,.72,.5]),
    part('hip_bone', 'Hip bone', K+'hip_bone', BONE), part('femur', 'Thigh bone', K+'femur', [.78,.82,.65]), part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]), part('erector_spinae', 'Back muscles', M+'erector_spinae', [.7,.35,.35]),
    part('iliopsoas', 'Hip flexor (iliopsoas)', M+'iliopsoas', [.85,.5,.45]), part('gluteus_maximus', 'Gluteus maximus', M+'gluteus_maximus', [.8,.3,.4]), part('gluteus_medius', 'Gluteus medius', M+'gluteus_medius', [.65,.3,.5]), part('gluteus_minimus', 'Gluteus minimus', M+'gluteus_minimus', [.95,.6,.7])],
  // one region each, cut out of the TotalSegmentator dataset (tools/cut_totalseg.py)
  ctchest:[part('heart', 'Heart', C+'heart', [.85,.25,.28]), part('aorta', 'Aorta', C+'aorta', [.95,.2,.15]), part('superior_vena_cava', 'Superior vena cava', C+'superior_vena_cava', [.3,.6,.9]),
    part('inferior_vena_cava', 'Inferior vena cava', C+'inferior_vena_cava', [.2,.4,.75]), part('pulmonary_veins', 'Pulmonary veins', C+'pulmonary_veins', [.98,.5,.4]),
    part('right_upper_lobe', 'Right upper lobe', R+'right_upper_lobe', [.93,.62,.62]), part('right_middle_lobe', 'Right middle lobe', R+'right_middle_lobe', [.95,.74,.5]), part('right_lower_lobe', 'Right lower lobe', R+'right_lower_lobe', [.82,.46,.55]),
    part('left_upper_lobe', 'Left upper lobe', R+'left_upper_lobe', [.86,.6,.74]), part('left_lower_lobe', 'Left lower lobe', R+'left_lower_lobe', [.68,.45,.66]), part('trachea', 'Trachea', R+'trachea', [.8,.88,.95]),
    part('oesophagus', 'Oesophagus', D+'oesophagus', [.9,.6,.55]), part('liver', 'Liver', D+'liver', [.62,.24,.2]), part('thoracic_vertebrae', 'Thoracic vertebrae', K+'thoracic_vertebrae', [.75,.82,.6]),
    part('ribs', 'Ribs', K+'ribs', BONE), part('sternum', 'Breastbone', K+'sternum', [.95,.7,.45]), part('costal_cartilage', 'Costal cartilage', K+'costal_cartilage', DISC),
    part('clavicula', 'Collarbone', K+'clavicle', [.8,.7,.9]), part('scapula', 'Shoulder blade', K+'scapula', [.6,.8,.55]), part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]), part('erector_spinae', 'Back muscles', M+'erector_spinae', [.7,.35,.35])],
  ctpelvis:[part('hip_bone', 'Hip bone', K+'hip_bone', BONE), part('sacrum', 'Sacrum', K+'sacrum', [.95,.72,.5]), part('femur', 'Thigh bone', K+'femur', [.78,.82,.65]), part('lumbar_vertebrae', 'Lumbar vertebrae', K+'lumbar_vertebrae', [.6,.75,.85]),
    part('bladder', 'Bladder', U+'bladder', [.95,.85,.4]), part('prostate', 'Prostate', 'reproductive-system/prostate', [.6,.75,.95]), part('small_intestine', 'Small intestine', D+'small_intestine', [.95,.6,.5]), part('large_intestine', 'Large intestine', D+'large_intestine', [.75,.45,.35]),
    part('iliac_artery', 'Iliac artery', C+'common_iliac_artery', [.98,.45,.3]), part('iliac_vein', 'Iliac vein', C+'common_iliac_vein', [.35,.6,.95]),
    part('iliopsoas', 'Hip flexor (iliopsoas)', M+'iliopsoas', [.85,.5,.45]), part('gluteus_maximus', 'Gluteus maximus', M+'gluteus_maximus', [.8,.3,.4]), part('gluteus_medius', 'Gluteus medius', M+'gluteus_medius', [.65,.3,.5]), part('gluteus_minimus', 'Gluteus minimus', M+'gluteus_minimus', [.95,.6,.7]),
    part('erector_spinae', 'Back muscles', M+'erector_spinae', [.7,.35,.35])],
  ctknee:[part('femur', 'Thigh bone', K+'femur', BONE), part('tibia', 'Shin bone', K+'tibia', [.88,.8,.66]), part('fibula', 'Fibula', K+'fibula', [.75,.8,.62]), part('patella', 'Kneecap', K+'patella', [.95,.72,.45])],
  ctspine:[part('thoracic_vertebrae', 'Thoracic vertebrae', K+'thoracic_vertebrae', [.75,.82,.6]), part('lumbar_vertebrae', 'Lumbar vertebrae', K+'lumbar_vertebrae', [.6,.75,.85]), part('sacrum', 'Sacrum', K+'sacrum', [.95,.72,.5]),
    part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]), part('ribs', 'Ribs', K+'ribs', BONE), part('erector_spinae', 'Back muscles', M+'erector_spinae', [.7,.35,.35]), part('iliopsoas', 'Hip flexor (iliopsoas)', M+'iliopsoas', [.85,.5,.45]),
    part('kidney', 'Kidney', U+'kidney', [.72,.32,.4]), part('aorta', 'Aorta', C+'aorta', [.95,.2,.15]), part('inferior_vena_cava', 'Inferior vena cava', C+'inferior_vena_cava', [.2,.4,.75]), part('liver', 'Liver', D+'liver', [.62,.24,.2]), part('spleen', 'Spleen', I+'spleen', [.55,.3,.55])],
  cthead:[part('brain', 'Brain', N+'brain', [.86,.55,.55]), part('skull', 'Skull', K+'skull', BONE), part('mandible', 'Lower jaw', K+'mandible', [.85,.75,.62]), part('teeth', 'Teeth', D+'teeth', [.98,.97,.92]),
    part('eye', 'Eye', S+'eye', [.45,.85,.4]), part('lens', 'Lens', S+'lens', [.98,.92,.55]), part('optic_nerve', 'Optic nerve', S+'optic_nerve', [.95,.85,.45]),
    part('nasal_cavity', 'Nasal cavity', R+'nasal_cavity', [.6,.8,.95]), part('nasopharynx', 'Nasopharynx', R+'nasopharynx', [.4,.7,.95]), part('oropharynx', 'Oropharynx', R+'oropharynx', [.3,.55,.9]), part('laryngopharynx', 'Laryngopharynx', R+'laryngopharynx', [.45,.45,.9]),
    part('soft_palate', 'Soft palate', D+'soft_palate', [.95,.6,.7]), part('parotid_gland', 'Parotid gland', D+'parotid_gland', [.98,.8,.4]), part('submandibular_gland', 'Submandibular gland', D+'submandibular_gland', [.9,.65,.3]),
    part('outer_ear', 'Ear canal', S+'outer_ear', [.75,.6,.9]), part('atlas', 'Atlas', K+'atlas', [.95,.6,.45]), part('axis', 'Axis', K+'axis', [.6,.8,.55]), part('cervical_vertebrae', 'Cervical vertebrae', K+'cervical_vertebrae', [.7,.8,.85]),
    part('spinal_cord', 'Spinal cord', N+'spinal_cord', [.98,.85,.35]), part('internal_carotid', 'Internal carotid artery', C+'internal_carotid', [.95,.2,.15]), part('internal_jugular_vein', 'Internal jugular vein', C+'internal_jugular_vein', [.25,.45,.95])],
};
// the models of tools/bodies.txt
for (const m in BODIES) PARTS[m] = BODIES[m].parts.map(([key, name, , bk, color]) => part(key, name, bk, color));

const texture = (n, data) => { const x = new THREE.Data3DTexture(data, n, n, n); x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.format = THREE.RedFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.NearestFilter; x.unpackAlignment = 1; x.needsUpdate = true; return x; };
export const uLab = {value:texture(1, new Uint8Array(1))}, uSel = {value:0};        // shared by the materials of surfaces and scans
let grid = null;                                                                  // {n, data} of the picture on the screen
export function useGrid(g){ uSel.value = 0; if (grid === g) return; grid = g; uLab.value.dispose(); uLab.value = g ? (g.tex ||= texture(g.n, g.data)) : texture(1, new Uint8Array(1)); }

// The surfaces: like the other scans, and with a part picked that one glows while the rest turns into a thin veil, so inner parts show.
function withParts(mat){
  const cut = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    cut(sh); sh.uniforms.lab = uLab; sh.uniforms.uSel = uSel; sh.uniforms.uMark = uMark;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aUVW;\nvarying vec3 vUVW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUVW = aUVW;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler3D;\nuniform sampler3D lab;\nuniform int uSel;\nuniform vec3 uMark;\nvarying vec3 vUVW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uSel > 0){
          if (int(texture(lab, vUVW).r * 255.0 + 0.5) == uSel) diffuseColor.rgb = mix(diffuseColor.rgb, uMark, 0.85);
          else { if (mod(floor(gl_FragCoord.x) + 2.0*floor(gl_FragCoord.y), 4.0) > 0.5) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.68, 0.8), 0.6); }   // the rest: a pale veil
        }`);
  };
  mat.customProgramCacheKey = () => 'parts'; return mat;
}
const look = (specular, shininess) => withParts(cutLook(new THREE.MeshPhongMaterial({vertexColors:true, specular, shininess, side:THREE.DoubleSide})));
export const partsMat = look(0x444444, 30), cellMat = look(0xffffff, 140);

// every cube gets the place in the finished picture of each of its points
export function addPlaces(geoms, slots){
  geoms.forEach((g, i) => {
    if (!g || g.attributes.aUVW) return;
    const P = g.attributes.position, uvw = new Float32Array(P.count*3), c = slots[i].clone().multiplyScalar(SIZE/SP), w = GRID*SIZE;
    for (let k=0;k<P.count;k++){ uvw[k*3] = (c.x + P.getX(k))/w + .5; uvw[k*3+1] = (c.y + P.getY(k))/w + .5; uvw[k*3+2] = (c.z + P.getZ(k))/w + .5; }
    g.setAttribute('aUVW', new THREE.BufferAttribute(uvw, 3));
  });
}

export async function unpackGrid(buf){                        // models/*.lab: gzip of uint32 n and n*n*n numbers
  const raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(raw, 0, 1)[0]; return {n, data:new Uint8Array(raw, 4, n*n*n).slice()};
}
const at = (u, v, w) => { const n = grid.n, x = Math.floor(u*n), y = Math.floor(v*n), z = Math.floor(w*n); return x < 0 || y < 0 || z < 0 || x >= n || y >= n || z >= n ? 0 : grid.data[x + n*(y + n*z)]; };
// the first named place on the way from p (on the wall of a cube, direction d) into the little box, in a picture slid by shift
// (seen: false for a point that the cut along the screen plane has taken away)
function march(p, d, home, shift, seen){
  const w = GRID*SIZE, v = new THREE.Vector3(), place = (q, o) => q/w + .5 - o;
  for (let s=0;s<60;s++){
    v.copy(p).addScaledVector(d, s*SIZE/40 + .002);
    if (Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > SIZE*.5) break;
    if (seen && !seen(v)) continue;
    const k = at(place(home.x+v.x, shift.x), place(home.y+v.y, shift.y), place(home.z+v.z, shift.z)); if (k) return k;
  }
  return 0;
}
// like partAt for surfaces that are slid through the cube (js/slide.js): hits are the cubes themselves; homeOf: where a cube's content belongs
const inView = (mesh, seen) => seen && (v => seen(mesh.localToWorld(v.clone())));
export function partBehind(ray, hits, shift, homeOf, seen){
  if (!grid) return 0;
  for (const h of hits){
    const k = march(h.object.worldToLocal(h.point.clone()), ray.ray.direction.clone().transformDirection(h.object.matrixWorld.clone().invert()), homeOf(h.object), shift, inView(h.object, seen)); if (k) return k;
  }
  return 0;
}
// the number of the part under the finger (0: none). hits: what the ray meets among the cubes' contents; shift: how far a scan is slid
export const partGrid = () => grid;                             // for the tests
// the middle of part k in the finished picture, each coordinate from -.5 to .5
export function partCentre(k){
  if (!grid || !k) return null;
  if (!grid.centres){
    const n = grid.n, sum = [];
    for (let i=0, z=0; z<n; z++) for (let y=0; y<n; y++) for (let x=0; x<n; x++, i++){ const p = grid.data[i]; if (!p) continue; const s = sum[p] ||= [0,0,0,0]; s[0] += x; s[1] += y; s[2] += z; s[3]++; }
    grid.centres = sum.map(s => s && [0,1,2].map(j => (s[j]/s[3] + .5)/n - .5));
  }
  return grid.centres[k] || null;
}
export function partAt(ray, hits, shift, seen){
  if (!grid) return 0; const w = GRID*SIZE, v = new THREE.Vector3(), d = new THREE.Vector3();
  for (const h of hits){
    const mesh = h.object, c = mesh.parent.userData, uvw = mesh.geometry.attributes.aUVW, P = mesh.geometry.attributes.position; if (!uvw) continue;
    const home = new THREE.Vector3((uvw.getX(0) - .5)*w - P.getX(0), (uvw.getY(0) - .5)*w - P.getY(0), (uvw.getZ(0) - .5)*w - P.getZ(0));
    const p = mesh.worldToLocal(h.point.clone());
    if (!mesh.geometry.userData.volume){ const k = at((home.x+p.x)/w + .5, (home.y+p.y)/w + .5, (home.z+p.z)/w + .5); if (k) return k; continue; }
    // a scan: go on into the little box until something with a name comes (the first one, as you see it)
    d.copy(ray.ray.direction).transformDirection(mesh.matrixWorld.clone().invert());
    const k = march(p, d, home, shift, inView(mesh, seen)); if (k) return k;
  }
  return 0;
}
