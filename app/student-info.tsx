import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Modal,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../lib/theme';
import Text from '../components/ui/Text';
import Button from '../components/ui/Button';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_KEYS } from '../lib/tutorial';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db, auth, initializeUserProfile } from '../lib/firebase';
import { useAuth } from '../lib/auth';

// Define types for our hierarchical data
type SelectionItem = {
  label: string;
  value: string;
};

// Education level options
const DEGREE_LEVELS: SelectionItem[] = [
  { label: 'Undergraduate', value: 'undergraduate' },
  { label: 'Graduate (Master\'s)', value: 'graduate' },
];

// College options
const COLLEGES: SelectionItem[] = [
  { label: 'Business (Lucas College and Graduate School of Business)', value: 'business' },
  { label: 'Education (Connie L. Lurie College of Education)', value: 'education' },
  { label: 'Engineering (Charles W. Davidson College of Engineering)', value: 'engineering' },
  { label: 'Health and Human Sciences', value: 'health' },
  { label: 'Humanities and the Arts', value: 'humanities' },
  { label: 'Science', value: 'science' },
  { label: 'Social Sciences', value: 'social_sciences' },
  { label: 'Information, Data & Society', value: 'information' },
];

// Department options by college
const DEPARTMENTS_BY_COLLEGE: Record<string, SelectionItem[]> = {
  business: [
    { label: 'Accounting and Finance', value: 'accounting_finance' },
    { label: 'School of Information Systems and Technology', value: 'information_systems' },
    { label: 'Marketing and Business Analytics', value: 'marketing' },
    { label: 'Hospitality, Tourism, and Event Management', value: 'hospitality' },
    { label: 'School of Management', value: 'management' },
    { label: 'School of Global Innovation and Leadership', value: 'global_innovation' },
  ],
  engineering: [
    { label: 'Aerospace Engineering', value: 'aerospace' },
    { label: 'Aviation and Technology', value: 'aviation' },
    { label: 'Biomedical Engineering', value: 'biomedical' },
    { label: 'Chemical and Materials Engineering', value: 'chemical' },
    { label: 'Civil and Environmental Engineering', value: 'civil' },
    { label: 'Computer Engineering', value: 'computer_eng' },
    { label: 'Electrical Engineering', value: 'electrical' },
    { label: 'Industrial and Systems Engineering', value: 'industrial' },
    { label: 'Interdisciplinary Engineering', value: 'interdisciplinary' },
    { label: 'Mechanical Engineering', value: 'mechanical' },
  ],
  science: [
    { label: 'Biological Sciences', value: 'biology' },
    { label: 'Chemistry', value: 'chemistry' },
    { label: 'Computer Science', value: 'cs' },
    { label: 'Geology', value: 'geology' },
    { label: 'Mathematics and Statistics', value: 'math' },
    { label: 'Meteorology and Climate Science', value: 'meteorology' },
    { label: 'Physics and Astronomy', value: 'physics' },
  ],
  education: [
    { label: 'Child and Adolescent Development', value: 'child_dev' },
    { label: 'Communicative Disorders and Sciences', value: 'communicative' },
    { label: 'Counselor Education', value: 'counselor' },
    { label: 'Educational Leadership', value: 'ed_leadership' },
    { label: 'Teacher Education', value: 'teacher_ed' },
    { label: 'Special Education', value: 'special_ed' },
  ],
  health: [
    { label: 'Public Health and Recreation', value: 'public_health' },
    { label: 'Kinesiology', value: 'kinesiology' },
    { label: 'School of Nursing', value: 'nursing' },
    { label: 'Nutrition, Food Science and Packaging', value: 'nutrition' },
    { label: 'Occupational Therapy', value: 'ot' },
    { label: 'School of Social Work', value: 'social_work' },
  ],
  humanities: [
    { label: 'Art and Art History', value: 'art' },
    { label: 'Design', value: 'design' },
    { label: 'English and Comparative Literature', value: 'english' },
    { label: 'Linguistics and Language Development', value: 'linguistics' },
    { label: 'Music', value: 'music' },
    { label: 'Philosophy', value: 'philosophy' },
    { label: 'Film, Theatre, and Dance', value: 'film' },
    { label: 'World Languages and Literatures', value: 'languages' },
  ],
  social_sciences: [
    { label: 'African American Studies', value: 'afam' },
    { label: 'Anthropology', value: 'anthropology' },
    { label: 'Chicana and Chicano Studies', value: 'chicano' },
    { label: 'Communication Studies', value: 'communication' },
    { label: 'Economics', value: 'economics' },
    { label: 'Environmental Studies', value: 'environmental' },
    { label: 'History', value: 'history' },
    { label: 'Justice Studies', value: 'justice' },
    { label: 'Political Science', value: 'political' },
    { label: 'Psychology', value: 'psychology' },
    { label: 'Sociology', value: 'sociology' },
    { label: 'Urban and Regional Planning', value: 'urban' },
  ],
  information: [
    { label: 'Applied Data Science', value: 'data_science' },
    { label: 'School of Information', value: 'information' },
  ],
};

// Sample of some majors by department and degree level
const MAJORS_BY_DEPARTMENT_AND_LEVEL: Record<string, Record<string, SelectionItem[]>> = {
  undergraduate: {
    accounting_finance: [
      { label: 'Business Administration, Accounting Concentration, BS', value: 'bs_accounting' },
      { label: 'Business Administration, Accounting Information Systems Concentration, BS', value: 'bs_accounting_is' },
      { label: 'Business Administration, Corporate Accounting and Finance Concentration, BS', value: 'bs_corp_accounting' },
      { label: 'Business Administration, Finance Concentration, BS', value: 'bs_finance' },
      { label: 'Business Administration, Corporate Financial Management Concentration, BS', value: 'bs_corp_financial' },
    ],
    information_systems: [
      { label: 'Business Administration, Management Information Systems Concentration, BS', value: 'bs_mis' },
      { label: 'Business Information Systems, BS', value: 'bs_bis' },
      { label: 'Business Administration, Business Analytics Concentration, BS', value: 'bs_business_analytics' },
    ],
    marketing: [
      { label: 'Business Administration, Marketing Concentration, BS', value: 'bs_marketing' },
      { label: 'Business Administration, Digital Marketing Concentration, BS', value: 'bs_digital_marketing' },
      { label: 'Business Analytics, BS', value: 'bs_business_analytics' },
      { label: 'Business Administration, Marketing Analytics Concentration, BS', value: 'bs_marketing_analytics' },
    ],
    hospitality: [
      { label: 'Hospitality, Tourism and Event Management, BS', value: 'bs_hospitality' },
      { label: 'Event Management, BS', value: 'bs_event_management' },
      { label: 'Tourism Management, BS', value: 'bs_tourism' },
      { label: 'Restaurant Management, BS', value: 'bs_restaurant_mgmt' },
    ],
    management: [
      { label: 'Business Administration, Management Concentration, BS', value: 'bs_management' },
      { label: 'Business Administration, Human Resource Management Concentration, BS', value: 'bs_hrm' },
      { label: 'Business Administration, Entrepreneurship Concentration, BS', value: 'bs_entrepreneurship' },
      { label: 'Business Administration, Business Ethics & Corporate Social Responsibility, BS', value: 'bs_ethics_csr' },
    ],
    global_innovation: [
      { label: 'Business Administration, Global Operations Management Concentration, BS', value: 'bs_global_operations' },
      { label: 'Business Administration, International Business Concentration, BS', value: 'bs_international_business' },
      { label: 'Business Innovation, BS', value: 'bs_business_innovation' },
      { label: 'Business Administration, Supply Chain Management Concentration, BS', value: 'bs_supply_chain' },
    ],
    child_dev: [
      { label: 'Child and Adolescent Development, BA', value: 'ba_child_dev' },
      { label: 'Child and Adolescent Development (Early Development, Care, and Education), BA', value: 'ba_child_dev_early' },
      { label: 'Child and Adolescent Development (Educational Contexts), BA', value: 'ba_child_dev_edu' },
      { label: 'Child and Adolescent Development (Social and Community Contexts), BA', value: 'ba_child_dev_social' },
      { label: 'Child and Adolescent Development (Inclusive Contexts), BA', value: 'ba_child_dev_inclusive' },
    ],
    communicative: [
      { label: 'Communication Sciences and Disorders, BS', value: 'bs_comm_disorders' },
      { label: 'Communicative Disorders and Sciences, BA', value: 'ba_comm_disorders' },
      { label: 'Speech Pathology and Audiology, BS', value: 'bs_speech_pathology' },
    ],
    counselor: [
      { label: 'Education (Counseling Minor), BA', value: 'ba_education_counseling' },
      { label: 'Counseling Psychology (Minor)', value: 'minor_counseling_psych' },
    ],
    ed_leadership: [
      { label: 'Educational and Community Leadership, BA', value: 'ba_edu_leadership' },
      { label: 'Educational Studies, BA', value: 'ba_educational_studies' },
    ],
    teacher_ed: [
      { label: 'Liberal Studies (Teacher Preparation), BA', value: 'ba_liberal_studies' },
      { label: 'Elementary Education, BA', value: 'ba_elementary_ed' },
      { label: 'Secondary Education, BA', value: 'ba_secondary_ed' },
    ],
    special_ed: [
      { label: 'Special Education (Minor)', value: 'minor_special_ed' },
      { label: 'Inclusive Education (Minor)', value: 'minor_inclusive_ed' },
    ],
    cs: [
      { label: 'Computer Science, BS', value: 'bs_cs' },
      { label: 'Software Engineering, BS', value: 'bs_se' },
      { label: 'Data Science, BS', value: 'bs_ds' },
      { label: 'Artificial Intelligence, BS', value: 'bs_ai' },
      { label: 'Computer Science, Game Development Concentration, BS', value: 'bs_cs_game_dev' },
    ],
    biology: [
      { label: 'Biological Sciences, BA', value: 'ba_biology' },
      { label: 'Biological Sciences - Ecology and Evolution, BS', value: 'bs_biology_ecology' },
      { label: 'Biological Sciences - Marine Biology, BS', value: 'bs_marine_bio' },
      { label: 'Biological Sciences, Microbiology Concentration, BS', value: 'bs_microbio' },
      { label: 'Biological Sciences, Molecular Biology Concentration, BS', value: 'bs_molecular_bio' },
      { label: 'Biological Sciences, Systems Physiology Concentration, BS', value: 'bs_physiology' },
      { label: 'Biological Sciences, Bioinformatics Concentration, BS', value: 'bs_bioinformatics' },
    ],
    chemistry: [
      { label: 'Chemistry, BA', value: 'ba_chemistry' },
      { label: 'Chemistry, BS', value: 'bs_chemistry' },
      { label: 'Biochemistry, BS', value: 'bs_biochemistry' },
      { label: 'Chemistry, Medical Product Development Concentration, BS', value: 'bs_chem_med_product' },
    ],
    math: [
      { label: 'Mathematics, BA', value: 'ba_math' },
      { label: 'Mathematics, BS', value: 'bs_math' },
      { label: 'Mathematics, Applied Mathematics Concentration, BS', value: 'bs_applied_math' },
      { label: 'Mathematics, Statistics Concentration, BS', value: 'bs_statistics' },
      { label: 'Mathematics, Teaching Preparation Concentration, BA', value: 'ba_math_teaching' },
    ],
    aerospace: [
      { label: 'Aerospace Engineering, BS', value: 'bs_aerospace' },
      { label: 'Aerospace Engineering, Space Systems Concentration, BS', value: 'bs_aerospace_space' },
    ],
    aviation: [
      { label: 'Aviation, BS', value: 'bs_aviation' },
      { label: 'Aviation, Aviation Management Concentration, BS', value: 'bs_aviation_management' },
      { label: 'Aviation, Maintenance Management Concentration, BS', value: 'bs_maintenance_mgmt' },
      { label: 'Aviation, Flight Operations Concentration, BS', value: 'bs_flight_operations' },
      { label: 'Aviation, Professional Flight Concentration, BS', value: 'bs_prof_flight' },
      { label: 'Engineering Technology, Computer Network System Management Concentration, BS', value: 'bs_et_network' },
      { label: 'Engineering Technology, Manufacturing Systems Concentration, BS', value: 'bs_et_manufacturing' },
      { label: 'Aviation, Unmanned Aerial Systems Concentration, BS', value: 'bs_aviation_uas' },
    ],
    biomedical: [
      { label: 'Biomedical Engineering, BS', value: 'bs_biomedical' },
      { label: 'Biomedical Engineering, Biomaterials Concentration, BS', value: 'bs_biomedical_materials' },
    ],
    chemical: [
      { label: 'Chemical Engineering, BS', value: 'bs_chemical' },
      { label: 'Materials Engineering, BS', value: 'bs_materials' },
      { label: 'Chemical Engineering, Process Optimization Concentration, BS', value: 'bs_chemical_process' },
    ],
    civil: [
      { label: 'Civil Engineering, BS', value: 'bs_civil' },
      { label: 'Civil Engineering, Transportation Engineering Concentration, BS', value: 'bs_civil_transportation' },
      { label: 'Environmental Engineering, BS', value: 'bs_environmental_eng' },
    ],
    computer_eng: [
      { label: 'Computer Engineering, BS', value: 'bs_cpe' },
      { label: 'Software Engineering, BS', value: 'bs_software' },
      { label: 'Computer Engineering, Internet of Things Concentration, BS', value: 'bs_cpe_iot' },
    ],
    electrical: [
      { label: 'Electrical Engineering, BS', value: 'bs_ee' },
      { label: 'Electrical Engineering, Electronic Materials and Devices Concentration, BS', value: 'bs_ee_materials' },
      { label: 'Electrical Engineering, Power Systems Concentration, BS', value: 'bs_ee_power' },
    ],
    industrial: [
      { label: 'Industrial and Systems Engineering, BS', value: 'bs_industrial' },
      { label: 'Industrial and Systems Engineering, Human Factors Concentration, BS', value: 'bs_industrial_hf' },
    ],
    interdisciplinary: [
      { label: 'Interdisciplinary Engineering, BS', value: 'bs_interdisciplinary' },
      { label: 'Interdisciplinary Engineering, Sustainable Engineering Concentration, BS', value: 'bs_interdisciplinary_sustain' },
    ],
    mechanical: [
      { label: 'Mechanical Engineering, BS', value: 'bs_me' },
      { label: 'Mechanical Engineering, Robotics Concentration, BS', value: 'bs_me_robotics' },
      { label: 'Mechanical Engineering, Thermal-Fluids Concentration, BS', value: 'bs_me_thermal' },
    ],
    psychology: [
      { label: 'Psychology, BA', value: 'ba_psych' },
      { label: 'Psychology, BS', value: 'bs_psych' },
      { label: 'Psychology, Forensic Psychology Concentration, BS', value: 'bs_forensic_psych' },
      { label: 'Psychology, Clinical Psychology Concentration, BS', value: 'bs_clinical_psych' },
    ],
    physics: [
      { label: 'Physics, BA', value: 'ba_physics' },
      { label: 'Physics, BS', value: 'bs_physics' },
      { label: 'Physics, BA (Preparation for Teaching)', value: 'ba_physics_teaching' },
      { label: 'Physics, Astrophysics Concentration, BS', value: 'bs_astrophysics' },
      { label: 'Physics, Quantum Physics Concentration, BS', value: 'bs_quantum_physics' },
    ],
    public_health: [
      { label: 'Public Health, BS', value: 'bs_public_health' },
      { label: 'Public Health, Community Health Education Concentration, BS', value: 'bs_public_health_che' },
      { label: 'Recreation Management, BS', value: 'bs_recreation_mgmt' },
      { label: 'Recreation Management, Therapeutic Recreation Concentration, BS', value: 'bs_therapeutic_rec' },
    ],
    kinesiology: [
      { label: 'Kinesiology, BS', value: 'bs_kinesiology' },
      { label: 'Kinesiology, Exercise and Fitness Concentration, BS', value: 'bs_kines_fitness' },
      { label: 'Kinesiology, Physical Education Teacher Education Concentration, BS', value: 'bs_kines_pe' },
      { label: 'Kinesiology, Sport Management Concentration, BS', value: 'bs_kines_sport_mgmt' },
    ],
    nursing: [
      { label: 'Nursing, BS', value: 'bs_nursing' },
      { label: 'Nursing, RN to BSN Concentration, BS', value: 'bs_nursing_rn_bsn' },
    ],
    nutrition: [
      { label: 'Nutritional Science, BS', value: 'bs_nutritional_science' },
      { label: 'Nutritional Science, Dietetics Concentration, BS', value: 'bs_nutrition_dietetics' },
      { label: 'Food Science and Technology, BS', value: 'bs_food_science' },
      { label: 'Packaging, BS', value: 'bs_packaging' },
    ],
    ot: [
      { label: 'Pre-Occupational Therapy, BS', value: 'bs_pre_ot' },
    ],
    social_work: [
      { label: 'Social Work, BS', value: 'bs_social_work' },
      { label: 'Social Work, Community Mental Health Concentration, BS', value: 'bs_social_work_cmh' },
    ],
    geology: [
      { label: 'Geology, BS', value: 'bs_geology' },
      { label: 'Earth System Science, BS', value: 'bs_earth_system_science' },
      { label: 'Geology (Minor)', value: 'minor_geology' },
    ],
  },
  graduate: {
    accounting_finance: [
      { label: 'Accountancy, MS', value: 'ms_accountancy' },
      { label: 'Taxation, MS', value: 'ms_taxation' },
      { label: 'Financial Analysis and Valuation, MS', value: 'ms_financial_analysis' },
    ],
    information_systems: [
      { label: 'Information Systems, MS', value: 'ms_is' },
      { label: 'Information Systems Management, MS', value: 'ms_ism' },
      { label: 'Information Security and Assurance, MS', value: 'ms_info_security' },
    ],
    marketing: [
      { label: 'Marketing, MS', value: 'ms_marketing' },
      { label: 'Business Analytics, MS', value: 'ms_business_analytics' },
      { label: 'Digital Marketing Analytics, MS', value: 'ms_digital_marketing' },
    ],
    hospitality: [
      { label: 'Hospitality Management, MS', value: 'ms_hospitality' },
      { label: 'Event Management, MS', value: 'ms_event_management' },
      { label: 'Strategic Tourism Management, MS', value: 'ms_tourism_mgmt' },
    ],
    management: [
      { label: 'Business Administration (MBA), Management Concentration', value: 'mba_management' },
      { label: 'Human Resource Management, MS', value: 'ms_hrm' },
      { label: 'Organizational Development, MS', value: 'ms_org_development' },
    ],
    global_innovation: [
      { label: 'Global Leadership, MS', value: 'ms_global_leadership' },
      { label: 'Business Innovation, MS', value: 'ms_business_innovation' },
      { label: 'Supply Chain Management, MS', value: 'ms_supply_chain' },
      { label: 'Sustainable Business, MS', value: 'ms_sustainable_business' },
    ],
    child_dev: [
      { label: 'Child and Adolescent Development, MA', value: 'ma_child_dev' },
      { label: 'Early Childhood Education, MA', value: 'ma_early_childhood' },
    ],
    communicative: [
      { label: 'Communication Sciences and Disorders, MS', value: 'ms_comm_disorders' },
      { label: 'Speech-Language Pathology, MS', value: 'ms_speech_pathology' },
      { label: 'Audiology, AuD', value: 'aud_audiology' },
    ],
    counselor: [
      { label: 'Counseling (Career Counseling), MS', value: 'ms_counseling_career' },
      { label: 'Counseling (Marriage, Couple, and Family Counseling), MS', value: 'ms_counseling_family' },
      { label: 'Counseling (School Counseling), MS', value: 'ms_counseling_school' },
      { label: 'Counseling (Rehabilitation Counseling), MS', value: 'ms_counseling_rehab' },
      { label: 'Counseling Psychology, MS', value: 'ms_counseling_psych' },
    ],
    ed_leadership: [
      { label: 'Educational Leadership, MA', value: 'ma_educational_leadership' },
      { label: 'Educational Leadership and Policy Studies, MA', value: 'ma_edlp' },
      { label: 'Educational Leadership (Higher Education Leadership), EdD', value: 'edd_higher_ed' },
      { label: 'Educational Leadership (P-12 Leadership), EdD', value: 'edd_p12_leadership' },
    ],
    teacher_ed: [
      { label: 'Teaching (Multiple Subject), MA', value: 'ma_teaching_multiple' },
      { label: 'Teaching (Single Subject), MA', value: 'ma_teaching_single' },
      { label: 'Education (Curriculum and Instruction), MA', value: 'ma_curriculum' },
      { label: 'STEM Education, MA', value: 'ma_stem_ed' },
    ],
    special_ed: [
      { label: 'Special Education Teaching (Mild/Moderate Support Needs), MA', value: 'ma_sped_mild' },
      { label: 'Special Education Teaching (Extensive Support Needs), MA', value: 'ma_sped_extensive' },
      { label: 'Special Education Teaching (Early Childhood), MA', value: 'ma_sped_early' },
      { label: 'Inclusive Education Leadership, MA', value: 'ma_inclusive_ed' },
    ],
    cs: [
      { label: 'Computer Science, MS', value: 'ms_cs' },
      { label: 'Software Engineering, MS', value: 'ms_se' },
      { label: 'Data Science, MS', value: 'ms_ds' },
      { label: 'Artificial Intelligence, MS', value: 'ms_ai' },
      { label: 'Cybersecurity, MS', value: 'ms_cybersecurity' },
      { label: 'Computer Science, PhD', value: 'phd_cs' },
    ],
    biology: [
      { label: 'Biological Sciences, MA', value: 'ma_biology' },
      { label: 'Biological Sciences, Ecology and Evolution Concentration, MS', value: 'ms_biology_ecology' },
      { label: 'Biological Sciences, Molecular Biology and Microbiology Concentration, MS', value: 'ms_molecular_bio' },
      { label: 'Biological Sciences, Physiology Concentration, MS', value: 'ms_physiology' },
      { label: 'Biotechnology, MBT', value: 'mbt_biotech' },
      { label: 'Biological Sciences, PhD', value: 'phd_biology' },
    ],
    chemistry: [
      { label: 'Chemistry, MS', value: 'ms_chemistry' },
      { label: 'Chemistry, Biochemistry Concentration, MS', value: 'ms_biochemistry' },
      { label: 'Chemistry, PhD', value: 'phd_chemistry' },
    ],
    math: [
      { label: 'Mathematics, MA', value: 'ma_math' },
      { label: 'Mathematics, MS', value: 'ms_math' },
      { label: 'Statistics, MS', value: 'ms_statistics' },
      { label: 'Applied Mathematics, MS', value: 'ms_applied_math' },
    ],
    aerospace: [
      { label: 'Aerospace Engineering, MS', value: 'ms_aerospace' },
      { label: 'Aerospace Engineering, Space Systems Concentration, MS', value: 'ms_aerospace_space' },
      { label: 'Aerospace Engineering, PhD', value: 'phd_aerospace' },
    ],
    aviation: [
      { label: 'Engineering Technology, MS', value: 'ms_engineering_tech' },
      { label: 'Aviation and Transportation Management, MS', value: 'ms_aviation_transport' },
    ],
    biomedical: [
      { label: 'Biomedical Engineering, MS', value: 'ms_biomedical' },
      { label: 'Biomedical Engineering, Biomedical Devices Concentration, MS', value: 'ms_biomed_devices' },
      { label: 'Biomedical Engineering, Computational Biology Concentration, MS', value: 'ms_biomed_comp_bio' },
      { label: 'Biomedical Engineering, PhD', value: 'phd_biomedical' },
    ],
    chemical: [
      { label: 'Chemical Engineering, MS', value: 'ms_chemical' },
      { label: 'Materials Engineering, MS', value: 'ms_materials' },
      { label: 'Chemical Engineering, PhD', value: 'phd_chemical' },
    ],
    civil: [
      { label: 'Civil Engineering, MS', value: 'ms_civil' },
      { label: 'Environmental Engineering, MS', value: 'ms_environmental_eng' },
      { label: 'Civil Engineering, PhD', value: 'phd_civil' },
    ],
    computer_eng: [
      { label: 'Computer Engineering, MS', value: 'ms_cpe' },
      { label: 'Software Engineering, MS', value: 'ms_software' },
      { label: 'Artificial Intelligence, MS', value: 'ms_ai' },
      { label: 'Computer Engineering, PhD', value: 'phd_cpe' },
    ],
    electrical: [
      { label: 'Electrical Engineering, MS', value: 'ms_ee' },
      { label: 'Electrical Engineering, Electronic Systems Concentration, MS', value: 'ms_ee_electronic' },
      { label: 'Electrical Engineering, PhD', value: 'phd_ee' },
    ],
    industrial: [
      { label: 'Engineering Management, MS', value: 'ms_eng_management' },
      { label: 'Human Factors/Ergonomics, MS', value: 'ms_human_factors' },
      { label: 'Human Factors/Ergonomics, User Experience Concentration, MS', value: 'ms_ux' },
      { label: 'Industrial and Systems Engineering, MS', value: 'ms_industrial' },
      { label: 'Industrial and Systems Engineering, PhD', value: 'phd_industrial' },
    ],
    interdisciplinary: [
      { label: 'Engineering, MS', value: 'ms_engineering' },
      { label: 'Engineering, PhD', value: 'phd_engineering' },
    ],
    mechanical: [
      { label: 'Mechanical Engineering, MS', value: 'ms_mechanical' },
      { label: 'Mechanical Engineering, Mechatronics Concentration, MS', value: 'ms_mechatronics' },
      { label: 'Mechanical Engineering, PhD', value: 'phd_mechanical' },
    ],
    psychology: [
      { label: 'Psychology, Industrial/Organizational Psychology Concentration, MS', value: 'ms_io_psych' },
      { label: 'Psychology, Research and Experimental Psychology Concentration, MA', value: 'ma_exp_psych' },
      { label: 'Psychology, Clinical Psychology Concentration, MS', value: 'ms_clinical_psych' },
      { label: 'Psychology, PhD', value: 'phd_psychology' },
    ],
    physics: [
      { label: 'Physics, MS', value: 'ms_physics' },
      { label: 'Physics, MA', value: 'ma_physics' },
      { label: 'Quantum Technology, MS', value: 'ms_quantum_technology' },
      { label: 'Physics, PhD', value: 'phd_physics' },
    ],
    public_health: [
      { label: 'Public Health, MPH', value: 'mph_public_health' },
      { label: 'Public Health, Community Health Education Concentration, MPH', value: 'mph_che' },
      { label: 'Public Health, Health Administration Concentration, MPH', value: 'mph_health_admin' },
      { label: 'Recreation Administration, MA', value: 'ma_recreation' },
    ],
    kinesiology: [
      { label: 'Kinesiology, MA', value: 'ma_kinesiology' },
      { label: 'Kinesiology, Exercise Physiology Concentration, MA', value: 'ma_kines_ex_phys' },
      { label: 'Kinesiology, Sport Management Concentration, MA', value: 'ma_kines_sport_mgmt' },
      { label: 'Kinesiology, Athletic Training Concentration, MS', value: 'ms_kines_athletic_training' },
      { label: 'Kinesiology, PhD', value: 'phd_kinesiology' },
    ],
    nursing: [
      { label: 'Nursing, MS', value: 'ms_nursing' },
      { label: 'Nursing, Family Nurse Practitioner Concentration, MS', value: 'ms_nursing_fnp' },
      { label: 'Nursing Practice, DNP', value: 'dnp_nursing' },
      { label: 'Nursing, PhD', value: 'phd_nursing' },
    ],
    nutrition: [
      { label: 'Nutritional Science, MS', value: 'ms_nutritional_science' },
      { label: 'Food Science, MS', value: 'ms_food_science' },
      { label: 'Packaging, MS', value: 'ms_packaging' },
      { label: 'Nutritional Science, PhD', value: 'phd_nutritional_science' },
    ],
    ot: [
      { label: 'Occupational Therapy, MS', value: 'ms_occupational_therapy' },
      { label: 'Occupational Therapy, Advanced Clinical Practice Concentration, OTD', value: 'otd_clinical' },
      { label: 'Occupational Therapy, Leadership and Education Concentration, OTD', value: 'otd_leadership' },
    ],
    social_work: [
      { label: 'Social Work, MSW', value: 'msw_social_work' },
      { label: 'Social Work, Clinical Social Work Concentration, MSW', value: 'msw_clinical' },
      { label: 'Social Work, Health and Aging Concentration, MSW', value: 'msw_health_aging' },
      { label: 'Social Work, School Social Work Concentration, MSW', value: 'msw_school' },
      { label: 'Social Work, PhD', value: 'phd_social_work' },
    ],
    geology: [
      { label: 'Geology, MS', value: 'ms_geology' },
      { label: 'Applied Geosciences, MS', value: 'ms_applied_geosciences' },
      { label: 'Hydrogeology, MS', value: 'ms_hydrogeology' },
      { label: 'Engineering Geology, MS', value: 'ms_engineering_geology' },
    ],
  }
};

// Define the selection steps
enum SelectionStep {
  DegreeLevel = 'Degree Level',
  College = 'College',
  Department = 'Department',
  Major = 'Major',
}

export default function StudentInfo() {
  const router = useRouter();
  const { user, hasStoredUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDegreeLevel, setSelectedDegreeLevel] = useState<SelectionItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    degreeLevel: '',
    degreeLevelLabel: '',
    college: '',
    collegeLabel: '',
    department: '',
    departmentLabel: '',
    major: '',
    majorLabel: '',
    graduationYear: 'Summer 2026',
    interests: [] as string[],
  });

  // Selection modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState<SelectionStep>(SelectionStep.DegreeLevel);
  const [currentOptions, setCurrentOptions] = useState<SelectionItem[]>([]);
  const [selectionPath, setSelectionPath] = useState<string[]>([]);
  
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(5); // Default to May (0-indexed)
  const [datePickerMode, setDatePickerMode] = useState<'date'>('date');
  const interests = [
    'AI & Machine Learning', 
    'Software Development', 
    'Entrepreneurship', 
    'Finance & Economics', 
    'Design & UX', 
    'Research', 
    'Data Science',
    'Networking',
    'Cybersecurity',
    'Robotics',
    'Sustainability',
    'Healthcare',
    'Gaming',
    'Cloud Computing',
    'Blockchain',
    'Marketing',
    'Leadership',
    'Public Speaking'
  ];

  // Replace tilt values with card animation values
  const card1Animation = useSharedValue(0);
  const card2Animation = useSharedValue(0);

  // Create simpler animation styles that don't rely on touch position
  const card1Style = useAnimatedStyle(() => {
    return {
      transform: [
        { perspective: 1000 },
        { scale: 0.98 + (card1Animation.value * 0.02) },
        { translateY: -5 * card1Animation.value },
        { rotateX: `${card1Animation.value * 2}deg` },
      ],
      shadowOpacity: 0.1 + (card1Animation.value * 0.1),
    };
  });

  const card2Style = useAnimatedStyle(() => {
    return {
      transform: [
        { perspective: 1000 },
        { scale: 0.98 + (card2Animation.value * 0.02) },
        { translateY: -5 * card2Animation.value },
        { rotateX: `${card2Animation.value * 2}deg` },
      ],
      shadowOpacity: 0.1 + (card2Animation.value * 0.1),
    };
  });

  // Replace touch handlers with simpler ones
  const activateCard1 = () => {
    card1Animation.value = withSpring(1, { damping: 15 });
  };

  const deactivateCard1 = () => {
    card1Animation.value = withSpring(0, { damping: 15 });
  };

  const activateCard2 = () => {
    card2Animation.value = withSpring(1, { damping: 15 });
  };

  const deactivateCard2 = () => {
    card2Animation.value = withSpring(0, { damping: 15 });
  };

  // Opens the picker modal with appropriate options based on the current step
  const openPicker = (step: SelectionStep) => {
    setCurrentStep(step);
    
    switch (step) {
      case SelectionStep.DegreeLevel:
        setCurrentOptions(DEGREE_LEVELS);
        break;
      case SelectionStep.College:
        setCurrentOptions(COLLEGES);
        break;
      case SelectionStep.Department:
        if (formData.college) {
          setCurrentOptions(DEPARTMENTS_BY_COLLEGE[formData.college] || []);
        }
        break;
      case SelectionStep.Major:
        if (formData.degreeLevel && formData.department) {
          setCurrentOptions(MAJORS_BY_DEPARTMENT_AND_LEVEL[formData.degreeLevel]?.[formData.department] || []);
        }
        break;
    }
    
    setModalVisible(true);
  };

  // Handles selection from the picker
  const handleSelection = (item: SelectionItem) => {
    switch (currentStep) {
      case SelectionStep.DegreeLevel:
        setFormData({
          ...formData,
          degreeLevel: item.value,
          degreeLevelLabel: item.label,
          college: '',
          collegeLabel: '',
          department: '',
          departmentLabel: '',
          major: '',
          majorLabel: '',
        });
        // Move to next step
        setCurrentStep(SelectionStep.College);
        setCurrentOptions(COLLEGES);
        setSelectionPath([item.label]);
        break;
      
      case SelectionStep.College:
        setFormData({
          ...formData, 
          college: item.value,
          collegeLabel: item.label,
          department: '',
          departmentLabel: '',
          major: '',
          majorLabel: '',
        });
        // Move to next step
        setCurrentStep(SelectionStep.Department);
        setCurrentOptions(DEPARTMENTS_BY_COLLEGE[item.value] || []);
        setSelectionPath([formData.degreeLevelLabel, item.label]);
        break;
      
      case SelectionStep.Department:
        setFormData({
          ...formData, 
          department: item.value,
          departmentLabel: item.label,
          major: '',
          majorLabel: '',
        });
        // Move to next step
        setCurrentStep(SelectionStep.Major);
        setCurrentOptions(MAJORS_BY_DEPARTMENT_AND_LEVEL[formData.degreeLevel]?.[item.value] || []);
        setSelectionPath([formData.degreeLevelLabel, formData.collegeLabel, item.label]);
        break;
      
      case SelectionStep.Major:
        setFormData({
          ...formData, 
          major: item.value,
          majorLabel: item.label,
        });
        setSelectionPath([formData.degreeLevelLabel, formData.collegeLabel, formData.departmentLabel, item.label]);
        setModalVisible(false);
        break;
    }
  };

  // Get display value for academic selection
  const getAcademicDisplay = () => {
    if (formData.majorLabel) {
      return formData.majorLabel;
    }
    if (formData.departmentLabel) {
      return 'Select Major';
    }
    if (formData.collegeLabel) {
      return 'Select Department';
    }
    if (formData.degreeLevelLabel) {
      return 'Select College';
    }
    return 'Select Degree Level';
  };

  const handleSubmit = async () => {
    try {
      // Validate required fields
      if (!formData.degreeLevel || !formData.college || !formData.department || !formData.major) {
        Alert.alert('Missing Information', 'Please fill out all required fields');
        return;
      }

      setIsSubmitting(true);
      console.log('Starting student info submission process');

      // Create studentInfo object
      const studentInfo = {
        degreeLevel: formData.degreeLevel,
        degreeLevelLabel: formData.degreeLevelLabel,
        college: formData.college,
        collegeLabel: formData.collegeLabel,
        department: formData.department,
        departmentLabel: formData.departmentLabel,
        major: formData.major,
        majorLabel: formData.majorLabel,
        graduationYear: formData.graduationYear,
        interests: formData.interests,
        name: formData.name,
        updatedAt: new Date().toISOString()
      };

      // First save to AsyncStorage for persistence
      await AsyncStorage.setItem('studentInfo', JSON.stringify(studentInfo));
      await AsyncStorage.setItem('studentInfoCompleted', 'true');
      console.log('Student info saved to AsyncStorage');

      // Get saved stage
      const savedStage = await AsyncStorage.getItem('selectedStage');
      console.log('Current saved stage:', savedStage);
      
      // Get stored user ID from AsyncStorage
      const storedUserId = await AsyncStorage.getItem('currentUserId');
      const storedUserData = await AsyncStorage.getItem('userData');
      let storedUser = null;
      if (storedUserData) {
        storedUser = JSON.parse(storedUserData);
      }
      
      console.log('StudentInfo - Current auth state:', { 
        firebaseUser: user ? user.uid : 'null',
        hasStoredUser,
        storedUserId: storedUserId || 'null'
      });
      
      // Save to Firestore if user is authenticated via Firebase
      if (user) {
        try {
          console.log('Using Firebase user to save to Firestore:', user.uid);
          
          // First check if user document exists
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (!userDoc.exists()) {
            // User document doesn't exist, create it first
            console.log('User document not found in Firestore, creating it first');
            await initializeUserProfile(
              user.uid, 
              user.email || '', 
              formData.name || user.displayName || ''
            );
            console.log('User profile initialized in Firestore');
          }
          
          // Update Firestore with student info
          await updateDoc(userDocRef, {
            studentInfo,
            stage: savedStage || 'ONBOARDING_COMPLETED',
            'profileCompletion.studentInfo': { completed: true, completedAt: new Date() }
          });
          
          console.log('Student info saved to Firestore for user:', user.uid);
        } catch (error) {
          console.error('Error saving to Firestore:', error);
          // Continue with local data even if Firestore fails
        }
      } else if (storedUserId && storedUser) {
        // We have a stored user ID but no active Firebase auth
        try {
          console.log('Using stored user ID to save to Firestore:', storedUserId);
          
          // First check if user document exists
          const userDocRef = doc(db, 'users', storedUserId);
          const userDoc = await getDoc(userDocRef);
          
          if (!userDoc.exists()) {
            // User document doesn't exist, create it first
            console.log('User document not found in Firestore, creating it first');
            await initializeUserProfile(
              storedUserId, 
              storedUser.email || '', 
              formData.name || storedUser.displayName || ''
            );
            console.log('User profile initialized in Firestore with stored user data');
          }
          
          // Now update the document
          await updateDoc(userDocRef, {
            studentInfo,
            stage: savedStage || 'ONBOARDING_COMPLETED',
            'profileCompletion.studentInfo': { completed: true, completedAt: new Date() }
          });
          console.log('Student info saved to Firestore using stored ID');
        } catch (error) {
          console.error('Error saving to Firestore with stored ID:', error);
        }
      } else {
        console.log('No authenticated user - using only AsyncStorage');
        Alert.alert(
          'Information Saved Locally',
          'Your profile has been saved locally. To ensure your data is securely stored and accessible across devices, please consider creating an account.',
          [
            { text: 'Continue Without Account', style: 'cancel' },
            { 
              text: 'Create Account', 
              onPress: () => {
                // First navigate to stage selection
                if (savedStage === 'ADMITTED') {
                  router.push('/(quiz)/admitted-questions');
                } else if (savedStage === 'STUDYING') {
                  router.push('/(quiz)/studying-questions');
                } else {
                  router.push('/(quiz)/stage');
                }
                
                // Then show login prompt after a short delay
                setTimeout(() => {
                  Alert.alert(
                    'Create an Account',
                    'Would you like to create an account now to save your progress?',
                    [
                      { text: 'Not Now', style: 'cancel' },
                      { text: 'Sign Up', onPress: () => router.push('/login') }
                    ]
                  );
                }, 500);
              } 
            }
          ]
        );
        return;
      }

      // Navigate based on saved stage
      if (savedStage === 'ADMITTED') {
        router.push('/(quiz)/admitted-questions');
      } else if (savedStage === 'STUDYING') {
        router.push('/(quiz)/studying-questions');
      } else {
        // Default to stage selection if no stage
        router.push('/(quiz)/stage');
      }
    } catch (error) {
      console.error('Error in handleSubmit:', error);
      Alert.alert('Error', 'Failed to save your information. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render the selection item in the list
  const renderSelectionItem = ({ item }: { item: SelectionItem }) => (
    <TouchableOpacity 
      style={styles.selectionItem} 
      onPress={() => handleSelection(item)}
    >
      <Text style={styles.selectionText}>{item.label}</Text>
    </TouchableOpacity>
  );

  // Add state for managing interest selector expansion
  const [interestsExpanded, setInterestsExpanded] = useState(false);

  // Add state for custom interest input
  const [customInterest, setCustomInterest] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={true}
        bounces={true}
        scrollsToTop={true}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="h1" style={styles.title}>Tell us about yourself</Text>
        <Text style={styles.subtitle}>Share a few details to help us personalize your experience!</Text>
        
        <Animated.View 
          style={[styles.card3d, card1Style]} 
          onTouchStart={activateCard1}
          onTouchEnd={deactivateCard1}
        >
          <View style={styles.inputContainer}>
            <Text variant="body2" style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Enter your name"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text variant="body2" style={styles.label}>Academic Program</Text>
            {formData.majorLabel && (
              <TouchableOpacity 
                style={styles.resetAcademicButton}
                onPress={() => {
                  setFormData({
                    ...formData,
                    degreeLevel: '',
                    degreeLevelLabel: '',
                    college: '',
                    collegeLabel: '',
                    department: '',
                    departmentLabel: '',
                    major: '',
                    majorLabel: '',
                  });
                  setSelectionPath([]);
                  setCurrentStep(SelectionStep.DegreeLevel);
                }}
              >
                <Ionicons name="refresh" size={16} color={colors.white} />
                <Text style={styles.resetAcademicButtonText}>Reset Academic Program</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => {
                // Determine which step to start with based on current selections
                if (!formData.degreeLevel) {
                  openPicker(SelectionStep.DegreeLevel);
                } else if (!formData.college) {
                  openPicker(SelectionStep.College);
                } else if (!formData.department) {
                  openPicker(SelectionStep.Department);
                } else if (!formData.major) {
                  openPicker(SelectionStep.Major);
                } else {
                  // If all selected, start over
                  openPicker(SelectionStep.DegreeLevel);
                }
              }}
            >
              <Text style={styles.pickerButtonText}>{getAcademicDisplay()}</Text>
              <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            
            {formData.majorLabel ? (
              <View style={styles.selectionPathContainer}>
                <Text style={styles.selectionPathText}>
                  {selectionPath.join(' > ')}
                </Text>
                <TouchableOpacity 
                  style={styles.resetButton}
                  onPress={() => {
                    setFormData({
                      ...formData,
                      degreeLevel: '',
                      degreeLevelLabel: '',
                      college: '',
                      collegeLabel: '',
                      department: '',
                      departmentLabel: '',
                      major: '',
                      majorLabel: '',
                    });
                    setSelectionPath([]);
                  }}
                >
                  <Text style={styles.resetButtonText}>Reset</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <View style={styles.inputContainer}>
            <Text variant="body2" style={styles.label}>Graduation semester</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setShowYearPicker(true)}
            >
              <Text style={styles.pickerButtonText}>{formData.graduationYear}</Text>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            
            {showYearPicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={new Date(selectedYear, selectedMonth, 1)}
                  mode="date"
                  display="spinner"
                  onChange={(event, selectedDate) => {
                    if (selectedDate && event.type !== 'dismissed') {
                      // Update the selected date components
                      const year = selectedDate.getFullYear();
                      const month = selectedDate.getMonth();
                      
                      setSelectedYear(year);
                      setSelectedMonth(month);
                      
                      // Determine the semester based on the month
                      let semester;
                      if (month >= 0 && month <= 2) {
                        semester = `Winter ${year}`;
                      } else if (month >= 3 && month <= 4) {
                        semester = `Spring ${year}`;
                      } else if (month >= 5 && month <= 8) {
                        semester = `Summer ${year}`;
                      } else {
                        semester = `Fall ${year}`;
                      }
                      
                      setFormData({ ...formData, graduationYear: semester });
                    }
                  }}
                  minimumDate={new Date(2024, 0, 1)}
                  maximumDate={new Date(2030, 11, 31)}
                />
                
                <View style={styles.datePickerButtonContainer}>
                  <TouchableOpacity 
                    style={styles.datePickerButton}
                    onPress={() => setShowYearPicker(false)}
                  >
                    <Text style={styles.datePickerButtonText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.card3d, card2Style]}
          onTouchStart={activateCard2}
          onTouchEnd={deactivateCard2}
        >
          <View style={styles.inputContainer}>
            <Text variant="body2" style={styles.label}>Top 3 interests</Text>
            
            {/* Collapsible interests picker */}
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setInterestsExpanded(!interestsExpanded)}
            >
              <View style={styles.selectedInterestsContainer}>
                {formData.interests.length > 0 ? (
                  formData.interests.map((interest, index) => (
                    <View key={interest} style={styles.selectedInterestChip}>
                      <Text style={styles.selectedInterestText}>{interest}</Text>
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({
                            ...prev,
                            interests: prev.interests.filter(i => i !== interest)
                          }));
                        }}
                        style={styles.removeInterestButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons name="close-circle" size={16} color={colors.white} />
                      </TouchableOpacity>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.pickerButtonText, { flex: 1 }]}>Select your interests</Text>
                )}
              </View>
              <Ionicons 
                name={interestsExpanded ? "chevron-up" : "chevron-down"} 
                size={20} 
                color={colors.textSecondary} 
              />
            </TouchableOpacity>
            
            {/* Expandable interests list */}
            {interestsExpanded && (
              <View style={styles.expandedInterestsContainer}>
                <View style={styles.interestsGrid}>
                  {interests.map((interest) => {
                    const isSelected = formData.interests.includes(interest);
                    const isDisabled = formData.interests.length >= 3 && !isSelected;
                    
                    return (
                      <TouchableOpacity
                        key={interest}
                        style={[
                          styles.interestOptionButton,
                          isSelected && styles.interestOptionSelected,
                          isDisabled && styles.interestOptionDisabled
                        ]}
                        disabled={isDisabled}
                        onPress={() => {
                          setFormData((prev) => {
                            const isAlreadySelected = prev.interests.includes(interest);
                            if (isAlreadySelected) {
                              return {
                                ...prev,
                                interests: prev.interests.filter(i => i !== interest)
                              };
                            } else if (prev.interests.length < 3) {
                              return {
                                ...prev, 
                                interests: [...prev.interests, interest]
                              };
                            }
                            return prev;
                          });
                        }}
                      >
                        <Text 
                          style={[
                            styles.interestOptionText,
                            isSelected && styles.interestOptionTextSelected,
                            isDisabled && styles.interestOptionTextDisabled
                          ]}
                        >
                          {interest}
                        </Text>
                        {isSelected && (
                          <View style={styles.checkmarkContainer}>
                            <Ionicons name="checkmark" size={16} color={colors.white} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                  
                  {/* Other option that shows text input when selected */}
                  <TouchableOpacity
                    style={[
                      styles.interestOptionButton,
                      styles.otherOptionButton,
                      showCustomInput && styles.interestOptionSelected
                    ]}
                    onPress={() => {
                      if (formData.interests.length < 3 || showCustomInput) {
                        setShowCustomInput(!showCustomInput);
                        if (showCustomInput && customInterest.trim()) {
                          // Remove the temporary "Other" placeholder if it exists
                          setFormData(prev => ({
                            ...prev,
                            interests: prev.interests.filter(i => i !== "Other (typing...)")
                          }));
                        } else if (!showCustomInput) {
                          // Add a temporary "Other" placeholder
                          setFormData(prev => {
                            if (prev.interests.length < 3) {
                              return {
                                ...prev,
                                interests: [...prev.interests, "Other (typing...)"]
                              };
                            }
                            return prev;
                          });
                        }
                      }
                    }}
                    disabled={formData.interests.length >= 3 && !showCustomInput}
                  >
                    <Text 
                      style={[
                        styles.interestOptionText,
                        showCustomInput && styles.interestOptionTextSelected,
                        formData.interests.length >= 3 && !showCustomInput && styles.interestOptionTextDisabled
                      ]}
                    >
                      Other
                    </Text>
                    <Ionicons 
                      name={showCustomInput ? "chevron-up" : "chevron-down"} 
                      size={16} 
                      color={showCustomInput ? colors.primary : colors.textSecondary} 
                    />
                  </TouchableOpacity>
                </View>
                
                {/* Custom interest input */}
                {showCustomInput && (
                  <View style={styles.customInterestContainer}>
                    <TextInput
                      style={styles.customInterestInput}
                      value={customInterest}
                      onChangeText={setCustomInterest}
                      placeholder="Type your interest here"
                      placeholderTextColor={colors.textTertiary}
                      autoFocus
                    />
                    <TouchableOpacity 
                      style={[
                        styles.addCustomInterestButton,
                        !customInterest.trim() && styles.addButtonDisabled
                      ]}
                      disabled={!customInterest.trim()}
                      onPress={() => {
                        if (customInterest.trim()) {
                          // Replace the "Other (typing...)" placeholder with the actual custom interest
                          setFormData(prev => {
                            const newInterests = prev.interests.filter(i => i !== "Other (typing...)");
                            return {
                              ...prev,
                              interests: [...newInterests, customInterest.trim()]
                            };
                          });
                          
                          // Reset and hide custom input
                          setCustomInterest('');
                          setShowCustomInput(false);
                          
                          // Here you would typically save this new interest to your database
                          // This is a placeholder for where you'd make an API call
                          console.log(`Adding new interest to database: ${customInterest.trim()}`);
                        }
                      }}
                    >
                      <Text style={[
                        styles.addCustomInterestText,
                        !customInterest.trim() && styles.addButtonTextDisabled
                      ]}>Add</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>
        </Animated.View>

        <View style={styles.buttonContainer}>
          <Button
            variant="primary"
            size="large"
            onPress={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
            style={styles.submitButton}
          >
            {isSubmitting ? "Saving..." : "Continue ➔"}
          </Button>
        </View>
      </ScrollView>

      {/* Hierarchical Picker Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{currentStep}</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            {selectionPath.length > 0 && (
              <View style={styles.breadcrumbContainer}>
                <Text style={styles.breadcrumbText}>{selectionPath.join(' > ')}</Text>
              </View>
            )}
            
            <FlatList
              data={currentOptions}
              renderItem={renderSelectionItem}
              keyExtractor={(item) => item.value}
              style={styles.selectionList}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl * 2,
  },
  title: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: spacing.xl,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  card3d: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  inputContainer: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  label: {
    color: colors.textSecondary,
  },
  input: {
    height: 56,
    backgroundColor: colors.gray100,
    borderRadius: 12,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.textPrimary,
  },
  pickerButton: {
    minHeight: 56,
    backgroundColor: colors.gray100,
    borderRadius: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerButtonText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  selectionPathContainer: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectionPathText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  resetButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    backgroundColor: colors.gray200,
    borderRadius: 8,
  },
  resetButtonText: {
    fontSize: 12,
    color: colors.textPrimary,
  },
  yearPickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  yearOption: {
    flex: 1,
    minWidth: '18%',
    height: 40,
    backgroundColor: colors.gray100,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
    marginVertical: 2,
  },
  yearOptionSelected: {
    backgroundColor: colors.primary,
  },
  yearOptionText: {
    color: colors.textPrimary,
  },
  yearOptionTextSelected: {
    color: colors.white,
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  interestButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.gray100,
    borderRadius: 20,
  },
  interestButtonSelected: {
    backgroundColor: colors.primary,
  },
  interestText: {
    color: colors.textPrimary,
  },
  interestTextSelected: {
    color: colors.white,
  },
  submitButton: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  closeButton: {
    padding: spacing.xs,
  },
  breadcrumbContainer: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  breadcrumbText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  selectionList: {
    maxHeight: '70%',
  },
  selectionItem: {
    padding: spacing.lg,
  },
  selectionText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.gray200,
    marginHorizontal: spacing.md,
  },
  datePickerContainer: {
    backgroundColor: colors.white,
    borderRadius: 10,
    paddingTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  datePickerButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  datePickerButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  datePickerButtonText: {
    color: colors.white,
    fontWeight: 'bold',
  },
  helperText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  selectedInterestsContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  selectedInterestChip: {
    backgroundColor: '#3B82F6', // Bright blue color
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: spacing.sm,
    paddingRight: 4,
    marginRight: spacing.xs,
    marginVertical: 2,
  },
  selectedInterestText: {
    color: colors.white,
    fontSize: 14,
    marginRight: 4,
    fontWeight: '500',
  },
  removeInterestButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  selectMoreText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  expandedInterestsContainer: {
    marginTop: spacing.sm,
    backgroundColor: colors.gray50,
    borderRadius: 12,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  interestOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    width: '48%', // Allow 2 columns with small gap
  },
  otherOptionButton: {
    borderStyle: 'dashed',
  },
  customInterestContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    backgroundColor: colors.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  customInterestInput: {
    flex: 1,
    padding: spacing.sm,
    fontSize: 14,
    color: colors.textPrimary,
  },
  addCustomInterestButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.gray300,
  },
  addCustomInterestText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  addButtonTextDisabled: {
    color: colors.gray500,
  },
  checkmarkContainer: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestOptionSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  interestOptionDisabled: {
    opacity: 0.5,
  },
  interestOptionText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  interestOptionTextSelected: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  interestOptionTextDisabled: {
    color: colors.textTertiary,
  },
  resetAcademicButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  resetAcademicButtonText: {
    color: colors.white,
    fontWeight: '500',
    fontSize: 14,
    marginLeft: 4,
  },
  buttonContainer: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});