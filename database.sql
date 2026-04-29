-- ══════════════════════════════════════════════════════
-- SCHEMA DE BASE DE DONNÉES POSTGRESQL - LUMIÈRE TUNISIE
-- ══════════════════════════════════════════════════════

-- 1. Table des Catégories
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- 2. Table des Marques
CREATE TABLE brands (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- 3. Table des Produits
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    brand_id INTEGER REFERENCES brands(id),
    category_id INTEGER REFERENCES categories(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(255),
    stars INTEGER DEFAULT 5,
    variants TEXT[], -- Tableau de variantes (ex: ['30 ml', '50 ml'])
    skin_type VARCHAR(100),
    badge VARCHAR(50), -- 'best', 'new', 'excl'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Table des Utilisateurs
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Table des Commandes
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    customer_firstname VARCHAR(255),
    customer_lastname VARCHAR(255),
    customer_tel VARCHAR(50),
    customer_address TEXT,
    customer_region VARCHAR(100),
    customer_zip VARCHAR(20),
    customer_email VARCHAR(255),
    total_price DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    status VARCHAR(50) DEFAULT 'en_attente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Table des Lignes de Commande
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price_at_purchase DECIMAL(10, 2) NOT NULL
);

-- ══════════════════════════════════════════════════════
-- INSERTION DES DONNÉES DU CATALOGUE (39 PRODUITS)
-- ══════════════════════════════════════════════════════

-- Insertion des Catégories
INSERT INTO categories (name) VALUES 
('Soin Visage'), ('Masque Visage'), ('Soin Corps & Visage'), ('Démaquillant'), 
('Soin Visage Anti-Acné'), ('Soin Corps'), ('Nettoyant Visage'), ('Masque Nuit'), 
('Protection Solaire'), ('Sérum Visage'), ('Soin Visage & Corps');

-- Insertion des Marques
INSERT INTO brands (name) VALUES 
('Nuxe'), ('Biodance'), ('Yves Rocher'), ('Eau Thermale Avène'), ('Botanical Handmade'), 
('Bioderma'), ('Neutrogena'), ('Nourishing Naturals'), ('Cetaphil'), ('Laneige'), 
('Axis-Y'), ('Medicube'), ('Uriage'), ('The Ordinary'), ('Eucerin'), 
('La Roche-Posay'), ('SVR'), ('Skin1004');

-- Insertion des Produits (Mapping via sous-requêtes pour brand_id et category_id)
-- Note: Pour simplifier l'insertion de masse dans ce script, on utilise une structure répétitive.

INSERT INTO products (brand_id, category_id, name, description, price, image_url, stars, variants, skin_type, badge)
VALUES 
((SELECT id FROM brands WHERE name='Nuxe'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Very Rose – Gommage Éclat Visage', 'Gommage exfoliant doux à base d''extrait de rose et de poudre de noyaux d''abricot.', 54.90, 'images/nuxe_very_rose_gommage.jpeg', 5, ARRAY['75 ml'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='Biodance'), (SELECT id FROM categories WHERE name='Masque Visage'), 'Bio Collagen Real Deep Mask', 'Masque en feuille au collagène de bas poids moléculaire.', 34.50, 'images/biodance_collagen_mask.jpeg', 5, ARRAY['34 g'], 'Tous types de peau', 'best'),
((SELECT id FROM brands WHERE name='Yves Rocher'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Pure Algue – Gommage Éclat', 'Gommage exfoliant à la micro-algue, 98% d''ingrédients naturels.', 44.90, 'images/yves_rocher_pure_algue.jpeg', 4, ARRAY['75 ml'], 'Peaux normales à mixtes', NULL),
((SELECT id FROM brands WHERE name='Eau Thermale Avène'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Gommage Doux Purifiant', 'Gommage nettoyant doux formulé à l''eau thermale d''Avène.', 49.90, 'images/avene_gommage_doux.jpeg', 5, ARRAY['50 ml'], 'Peaux sensibles', NULL),
((SELECT id FROM brands WHERE name='Botanical Handmade'), (SELECT id FROM categories WHERE name='Soin Corps & Visage'), 'Face Body Lotion – Cucumber', 'Lotion artisanale à la niacinamide et acide hyaluronique.', 62.00, 'images/botanical_face_body_lotion.jpeg', 4, ARRAY['100 ml'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='Eau Thermale Avène'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydrance – Gamme Hydratante', 'Gamme complète : sérum réhydratant Intense, Aqua-Gel crème et émulsion légère.', 85.00, 'images/avene_hydrance_gamme.jpeg', 5, ARRAY['Divers'], 'Peaux normales à très déshydratées', 'excl'),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Démaquillant'), 'Sensibio H2O – Eau Micellaire', 'Eau micellaire iconique qui nettoie, démaquille et apaise en douceur.', 51.50, 'images/bioderma_sensibio_h2o.jpeg', 5, ARRAY['500 ml'], 'Peaux sensibles', 'best'),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Soin Visage Anti-Acné'), 'Sébium Global & Sébium Hydra', 'Duo : soin intensif purifiant Fluidactiv + hydratation compensatrice.', 68.00, 'images/bioderma_sebium_global_hydra.jpeg', 5, ARRAY['30 ml / 40 ml'], 'Peaux à tendance acnéique', NULL),
((SELECT id FROM brands WHERE name='Neutrogena'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydro Boost – Water Gel', 'Gel hydratant intense à l''acide hyaluronique. Texture légère.', 74.00, 'images/neutrogena_hydro_boost_gel.jpeg', 5, ARRAY['50 ml'], 'Tous types de peau', 'best'),
((SELECT id FROM brands WHERE name='Nourishing Naturals'), (SELECT id FROM categories WHERE name='Soin Corps'), 'Sunset Glow – Body Scrub', 'Gommage corps artisanal naturel. Élimine cellules mortes.', 55.00, 'images/nourishing_sunset_glow_scrub.jpeg', 4, ARRAY['200 g'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='Cetaphil'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Oily Skin Cleanser', 'Nettoyant dermatologique enrichi en niacinamide et panthénol.', 47.50, 'images/cetaphil_oily_skin_cleanser.jpeg', 5, ARRAY['236 ml'], 'Peaux mixtes à grasses', NULL),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Soin Corps'), 'Atoderm – Gel Douche & Huile', 'Duo : gel douche ultra-douceur + huile de douche ultra-nourrissante.', 65.00, 'images/bioderma_atoderm_duo.jpeg', 4, ARRAY['1 litre'], 'Peaux sensibles normales à sèches', NULL),
((SELECT id FROM brands WHERE name='Laneige'), (SELECT id FROM categories WHERE name='Masque Nuit'), 'Water Sleeping Mask', 'Masque de nuit K-Beauty qui hydrate, illumine et adoucit.', 96.00, 'images/laneige_water_sleeping_mask.jpeg', 5, ARRAY['70 ml'], 'Tous types de peau', 'new'),
((SELECT id FROM brands WHERE name='Neutrogena'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydro Boost – Gamme Complète', 'Coffret : gel d''eau + crème de nuit + crème nourrissante.', 189.00, 'images/neutrogena_hydro_boost_gamme.jpeg', 5, ARRAY['50 ml chacun'], 'Tous types de peau', 'excl'),
((SELECT id FROM brands WHERE name='Axis-Y'), (SELECT id FROM categories WHERE name='Protection Solaire'), 'Complete No-Stress Sunscreen SPF 50+', 'Écran solaire minéral SPF 50+ PA++++. Formule vegan.', 75.00, 'images/axis_y_sunscreen.jpeg', 5, ARRAY['50 ml'], 'Tous types de peau', 'new'),
((SELECT id FROM brands WHERE name='Medicube'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'TXA Niacinamide 15 Serum', 'Sérum K-Beauty concentré TXA 15% + niacinamide.', 110.00, 'images/medicube_txa_niacinamide.jpeg', 5, ARRAY['30 ml'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='Uriage'), (SELECT id FROM categories WHERE name='Démaquillant'), 'Eau Micellaire Thermale', 'Eau micellaire purifiante qui démaquille et nettoie en douceur.', 32.50, 'images/uriage_eau_micellaire.jpeg', 4, ARRAY['250 ml'], 'Peaux mixtes à grasses', NULL),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Sensibio Gel Moussant', 'Gel nettoyant micellaire apaisant. Sans parfum, sans savon.', 43.00, 'images/bioderma_sensibio_gel_moussant_duo.jpeg', 5, ARRAY['200 ml','500 ml'], 'Peaux sensibles', NULL),
((SELECT id FROM brands WHERE name='Uriage'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Roséliane – Crème Anti-Rougeurs', 'Crème apaisante et hydratante qui diminue visiblement les rougeurs.', 57.50, 'images/uriage_roseliane.jpeg', 4, ARRAY['40 ml'], 'Peaux sensibles sujettes aux rougeurs', NULL),
((SELECT id FROM brands WHERE name='The Ordinary'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Azelaic Acid Suspension 10%', 'Suspension d''acide azélaïque 10% éclaircissante.', 30.50, 'images/the_ordinary_azelaic_acid.jpeg', 5, ARRAY['30 ml'], 'Tous types de peau', 'best'),
((SELECT id FROM brands WHERE name='Eucerin'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Anti-Pigment – Gel Nettoyant', 'Gel nettoyant anti-hyperpigmentation enrichi en 2% AHA.', 51.00, 'images/eucerin_anti_pigment.jpeg', 4, ARRAY['150 ml'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='La Roche-Posay'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Effaclar Sérum Ultra Concentré', 'Sérum anti-imperfections ultra-concentré avec peeling quotidien.', 103.00, 'images/lrp_effaclar_serum.jpeg', 5, ARRAY['30 ml'], 'Peaux à tendance acnéique', 'best'),
((SELECT id FROM brands WHERE name='La Roche-Posay'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Effaclar Sérum Ultra Concentré (Coffret)', 'Coffret avec acide salicylique, glycolique, LHA et niacinamide.', 103.00, 'images/lrp_effaclar_serum_boite.jpeg', 5, ARRAY['30 ml'], 'Peaux adultes acnéiques', NULL),
((SELECT id FROM brands WHERE name='La Roche-Posay'), (SELECT id FROM categories WHERE name='Soin Visage Anti-Acné'), 'Effaclar Duo Brésilien', 'Duo : mousse Reequilibrante acide salicylique + sérum.', 130.00, 'images/lrp_effaclar_duo_bresilien.jpeg', 5, ARRAY['100 g / 30 ml'], 'Peaux mixtes à grasses', NULL),
((SELECT id FROM brands WHERE name='Eau Thermale Avène'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Cleanance – Gel Nettoyant', 'Gel nettoyant purifiant et matifiant. Élimine sébum.', 46.50, 'images/avene_cleanance_gel.jpeg', 5, ARRAY['200 ml'], 'Peaux grasses à imperfections', NULL),
((SELECT id FROM brands WHERE name='Eau Thermale Avène'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Vitamin Activ Cg – Sérum Éclat', 'Sérum concentré Vitamine C ultra-optimisée.', 120.00, 'images/avene_vitamin_activ_cg.jpeg', 5, ARRAY['30 ml'], 'Tous types de peau', 'new'),
((SELECT id FROM brands WHERE name='SVR'), (SELECT id FROM categories WHERE name='Soin Visage Anti-Acné'), 'Sebiaclear – Gamme Complète', 'Trio : Hydra + Sérum gluconolactone 14% + Active Teinté.', 144.00, 'images/svr_sebiaclear_gamme.jpeg', 5, ARRAY['40/30/40 ml'], 'Peaux à tendance acnéique', 'excl'),
((SELECT id FROM brands WHERE name='SVR'), (SELECT id FROM categories WHERE name='Démaquillant'), 'Physiopure – Eau Micellaire', 'Eau micellaire purifiante au magnésium oxygénant.', 40.90, 'images/svr_physiopure_eau_micellaire.jpeg', 4, ARRAY['400 ml'], 'Peaux sensibles', NULL),
((SELECT id FROM brands WHERE name='SVR'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydraliane – Crème Riche', 'Crème riche acide hyaluronique + beurre d''amande douce.', 51.00, 'images/svr_hydraliane_creme.jpeg', 5, ARRAY['50 ml'], 'Peaux sensibles sèches', NULL),
((SELECT id FROM brands WHERE name='SVR'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Sebiaclear [AZ] – Ampoule Flash', 'Ampoule concentrée 15% acide azélaïque + niacinamide + zinc.', 63.50, 'images/svr_sebiaclear_az_ampoule.jpeg', 5, ARRAY['30 ml'], 'Peaux acnéiques et grasses', NULL),
((SELECT id FROM brands WHERE name='Eau Thermale Avène'), (SELECT id FROM categories WHERE name='Soin Visage & Corps'), 'Cicalfate+ – Crème Réparatrice', 'Crème réparatrice antibactérienne Cu-Zn et C-Restore.', 47.50, 'images/avene_cicalfate.jpeg', 5, ARRAY['40 ml'], 'Peaux sensibles irritées', NULL),
((SELECT id FROM brands WHERE name='SVR'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydra Sebiaclear – Réparateur', 'Soin réparateur hydratant niacinamide 5% + céramides.', 57.50, 'images/svr_hydra_sebiaclear.jpeg', 4, ARRAY['40 ml'], 'Peaux acnéiques', NULL),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Pigmentbio Foaming Cream', 'Crème nettoyante moussante éclaircissante. Exfolie et unifie.', 56.50, 'images/bioderma_pigmentbio.jpeg', 4, ARRAY['200 ml'], 'Peaux sensibles à taches', NULL),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Hydrabio Crème – Texture Riche', 'Crème hydratante brevetée Aquagenium.', 68.00, 'images/bioderma_hydrabio_creme.jpeg', 5, ARRAY['50 ml'], 'Peaux déshydratées sensibles', 'new'),
((SELECT id FROM brands WHERE name='La Roche-Posay'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Effaclar – Gel Nettoyant Purifiant', 'Gel nettoyant moussant purifiant formule améliorée.', 51.00, 'images/lrp_effaclar_gel_nettoyant.jpeg', 5, ARRAY['400 ml'], 'Peaux grasses et acnéiques', NULL),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Nettoyant Visage'), 'Sensibio Gel Moussant (Voyage)', 'Version voyage du gel moussant micellaire apaisant.', 27.00, 'images/bioderma_sensibio_gel_100ml.jpeg', 4, ARRAY['100 ml'], 'Peaux sensibles', NULL),
((SELECT id FROM brands WHERE name='The Ordinary'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Ascorbic Acid 8% + Alpha Arbutin 2%', 'Solution stable sans eau. Éclaircit le teint.', 34.00, 'images/the_ordinary_ascorbic_acid.jpeg', 5, ARRAY['30 ml'], 'Tous types de peau', NULL),
((SELECT id FROM brands WHERE name='Skin1004'), (SELECT id FROM categories WHERE name='Sérum Visage'), 'Madagascar Centella Ampoule', 'Ampoule centella asiatica 100% pure de Madagascar.', 68.00, 'images/skin1004_centella.jpeg', 5, ARRAY['55 ml'], 'Peaux sensibles et irritées', 'best'),
((SELECT id FROM brands WHERE name='Bioderma'), (SELECT id FROM categories WHERE name='Soin Visage'), 'Sébium Hydra – Ultra-Hydratant', 'Soin ultra-hydratant compensateur. Brevet Fluidactiv.', 54.50, 'images/bioderma_sebium_hydra.jpeg', 4, ARRAY['40 ml'], 'Peaux acnéiques desséchées', NULL);
