-- ============================================================================
-- ToiletSure 2.0 — Migration 003: Initial Sample Bengaluru Facilities Seed
-- Note: Illustrative sample facilities only. No fabricated user reviews seeded.
-- ============================================================================

INSERT INTO public.facilities (
  id, name, category, area, address, latitude, longitude, opening_hours,
  availability_status, verification_status, water_available, cleanliness_status,
  womens_facility, accessibility_information, access_conditions, last_verified_at
)
SELECT * FROM (
  VALUES
    (
      '11111111-1111-4111-8111-111111111101'::uuid,
      'Jayanagar 4th Block Complex Public Toilet',
      'Public Toilet',
      'Jayanagar',
      'Near BMTC Bus Stand, 11th Main Rd, 4th Block, Jayanagar (Sample Address)',
      12.9288, 77.5835,
      '05:30 AM – 10:30 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Accessible',
      'Free for outdoor workers and general public; drinking water tap outside.',
      NOW() - INTERVAL '1 day'
    ),
    (
      '11111111-1111-4111-8111-111111111102'::uuid,
      'BTM 2nd Stage Highway Fuel Station Partner',
      'Petrol Pump Partner',
      'BTM Layout',
      '16th Main Rd, BTM 2nd Stage, Bengaluru (Sample Address)',
      12.9152, 77.6092,
      '06:00 AM – 11:00 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Partial',
      'Free for auto/cab drivers, delivery riders, and fuel customers.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111103'::uuid,
      'JP Nagar 3rd Phase Metro Approach Facility',
      'Public Toilet',
      'JP Nagar',
      'Outer Ring Rd Service Lane, JP Nagar 3rd Phase (Sample Address)',
      12.9078, 77.5904,
      '06:00 AM – 09:30 PM',
      'Open', 'Reported', 'Unavailable', 'Poor',
      'Available', 'Accessible',
      'Nominal Rs. 5 maintenance fee; currently flagged for water shortage.',
      NOW() - INTERVAL '1 day'
    ),
    (
      '11111111-1111-4111-8111-111111111104'::uuid,
      'Gandhi Bazaar Market Commercial Arcade',
      'Commercial Establishment',
      'Basavanagudi',
      'DVG Road Junction, Gandhi Bazaar, Basavanagudi (Sample Address)',
      12.9424, 77.5719,
      '08:00 AM – 09:00 PM',
      'Open', 'Unverified', 'Available', 'Average',
      'Unavailable', 'Not Accessible',
      'Free for market vendors and delivery staff during shop hours.',
      NOW() - INTERVAL '42 days'
    ),
    (
      '11111111-1111-4111-8111-111111111105'::uuid,
      'Banashankari TTMC Side Public Toilet',
      'Public Toilet',
      'Banashankari',
      'Kanakapura Rd, near BSK 2nd Stage Bus Terminus (Sample Address)',
      12.9248, 77.5479,
      '05:30 AM – 10:00 PM (Maintenance Closure)',
      'Closed', 'Unverified', 'Unknown', 'Unknown',
      'Available', 'Accessible',
      'Temporarily closed in sample dataset for plumbing maintenance.',
      NOW() - INTERVAL '21 days'
    ),
    (
      '11111111-1111-4111-8111-111111111106'::uuid,
      'Koramangala 80 Feet Road Darshini Partner',
      'Restaurant Partner',
      'Koramangala',
      '4th Block, 80 Feet Rd, Koramangala (Sample Address)',
      12.9345, 77.6261,
      '07:00 AM – 10:30 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Not Accessible',
      'Open to delivery partners and outdoor workers without purchase required.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111107'::uuid,
      'Indiranagar 100 Feet Road Fuel Partner',
      'Petrol Pump Partner',
      'Indiranagar',
      '100 Feet Rd near 12th Main, Indiranagar (Sample Address)',
      12.9765, 77.6412,
      '06:00 AM – 11:30 PM',
      'Open', 'Unverified', 'Unknown', 'Average',
      'Available', 'Accessible',
      'Free access for workers; last verification is older than two weeks.',
      NOW() - INTERVAL '28 days'
    ),
    (
      '11111111-1111-4111-8111-111111111108'::uuid,
      'Malleshwaram 8th Cross Market Public Facility',
      'Public Toilet',
      'Malleshwaram',
      '8th Cross Market Lane, Malleshwaram (Sample Address)',
      13.0021, 77.5656,
      '06:00 AM – 09:00 PM',
      'Open', 'Reported', 'Available', 'Poor',
      'Available', 'Not Accessible',
      'Free public access; flagged for cleaning and latch repair.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111109'::uuid,
      'Jayanagar 9th Block East End Trade Hub',
      'Commercial Establishment',
      'Jayanagar',
      'East End Main Rd, 9th Block, Jayanagar (Sample Address)',
      12.9195, 77.5923,
      '09:00 AM – 08:30 PM',
      'Unknown', 'Unverified', 'Unknown', 'Unknown',
      'Unknown', 'Unknown',
      'Basement parking utility block; check with security desk.',
      NOW() - INTERVAL '55 days'
    ),
    (
      '11111111-1111-4111-8111-111111111110'::uuid,
      'Koramangala Sony Signal Partner Station',
      'Petrol Pump Partner',
      'Koramangala',
      '100 Feet Rd, near Sony World Junction, Koramangala (Sample Address)',
      12.9369, 77.6285,
      '24 Hours (Attendant 6 AM – 10 PM)',
      'Open', 'Verified', 'Available', 'Average',
      'Available', 'Accessible',
      'Free for drivers, delivery riders, and sanitation workers.',
      NOW() - INTERVAL '4 days'
    )
) AS seed_rows
WHERE NOT EXISTS (SELECT 1 FROM public.facilities LIMIT 1);
