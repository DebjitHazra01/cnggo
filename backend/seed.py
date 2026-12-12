from datetime import datetime, timedelta, timezone
from extensions import db
from models import (
    User,
    Station,
    StationOperator,
    DriverReport,
    StationVerification,
    FavouriteStation,
    Subscription,
    Notification,
    StationAnalytic,
    StationReview,
    StationChatMessage,
)
from utils.auth import hash_password


REAL_STATIONS_CATALOG = [
    # Kolkata / Howrah / Hooghly (Bengal Gas Company Limited & OMC Partner Stations)
    {
        "name": "IOCL Diesofill (I-438) CNG Station - Bally",
        "address": "Ground Floor, NH 2, Bypass Delhi Rd, Bally, Howrah, West Bengal 711323",
        "city": "Howrah",
        "state": "West Bengal",
        "latitude": 22.6500,
        "longitude": 88.3400,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": 4,
        "queue_level": "low",
        "estimated_wait_minutes": 10,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 11,
    },
    {
        "name": "Amar Service Station (BPCL / BGCL) - Sinthee More",
        "address": "277/2, Barrackpore Trunk Rd, near Sinthi More, Baranagar, Kolkata 700036",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.6337,
        "longitude": 88.3780,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": 6,
        "queue_level": "moderate",
        "estimated_wait_minutes": 14,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 16,
    },
    {
        "name": "Dankuni Super Service Station (IOCL)",
        "address": "State Highway 13, Housing Estate Colony, Dankuni, Hooghly 712311",
        "city": "Dankuni",
        "state": "West Bengal",
        "latitude": 22.6782,
        "longitude": 88.2878,
        "operational_status": "open",
        "opening_hours": "05:30 AM - 11:30 PM",
        "queue_length": 7,
        "queue_level": "moderate",
        "estimated_wait_minutes": 16,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 5,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 19,
    },
    {
        "name": "Drive In Petrol Pump (IOCL / BGCL) - Belgachia",
        "address": "63/2B, Belgachia Rd, Dutta Bagan, Belgachia, Kolkata 700037",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.6041,
        "longitude": 88.3853,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": 5,
        "queue_level": "moderate",
        "estimated_wait_minutes": 12,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 24,
    },
    {
        "name": "Debi CNG Station (BGCL) - Salt Lake Sector 1",
        "address": "Plot No. 12, DD Block, Sector 1, Bidhannagar, Kolkata 700064",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.5903,
        "longitude": 88.4120,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": 3,
        "queue_level": "low",
        "estimated_wait_minutes": 8,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 14,
    },
    {
        "name": "Superway Service Station - Kankurgachi",
        "address": "P-327, C.I.T. Road Scheme VI M, Opposite VIP Nursing Home, Kankurgachi, Kolkata 700054",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.5765,
        "longitude": 88.3855,
        "operational_status": "low_pressure",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": 10,
        "queue_level": "moderate",
        "estimated_wait_minutes": 25,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 3,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 32,
    },
    {
        "name": "Rupashi Bangla COCO Station (Bengal Gas) - New Town",
        "address": "Opposite City Centre II, Biswa Bangla Sarani, New Town, Kolkata 700157",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.6108,
        "longitude": 88.4521,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": 4,
        "queue_level": "low",
        "estimated_wait_minutes": 9,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 9,
    },
    # Expanded Verified West Bengal IndianOil / BPCL / Jio-BP / Adani CNG Stations
    {
        "name": "IndianOil CNG Station - Surjya Filling Station (Baghbazar)",
        "address": "P-38, Khirode Bidya Binode Avenue, Baghbazar, Kolkata, West Bengal 700003",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.6064,
        "longitude": 88.3696,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 45,
    },
    {
        "name": "IndianOil CNG Station - Lila Service Station (Behala)",
        "address": "No 62, Main Road, Buroshibtalla, Behala, Kolkata, West Bengal 700038",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.5026,
        "longitude": 88.3312,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 50,
    },
    {
        "name": "IndianOil CNG Station - Smart RO COCO (Newtown Action Area III)",
        "address": "Plot No AA, 3C/1, Action Area III, Kulberia, Newtown, Kolkata 700135",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.5554,
        "longitude": 88.5030,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 35,
    },
    {
        "name": "Jio-Bharat Petroleum CNG Station - Sodepur",
        "address": "Plot No 3395, 3396 & 3397, Khardah, Sukchar, Sodepur, Panihati, Kolkata 700115",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.7052,
        "longitude": 88.3792,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 30,
    },
    {
        "name": "Bharat Petroleum CNG Station - Atulanand (Salap, Howrah)",
        "address": "Salap More, NH 16, Howrah, West Bengal 711409",
        "city": "Howrah",
        "state": "West Bengal",
        "latitude": 22.5768,
        "longitude": 88.1910,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 28,
    },
    {
        "name": "Bharat Petroleum CNG Station - MANICK TRADERS (Baguiati)",
        "address": "Atghara, P.O. Rajarhat Gopalpur, Baguiati, Kolkata, West Bengal 700136",
        "city": "Kolkata",
        "state": "West Bengal",
        "latitude": 22.6253,
        "longitude": 88.4425,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 40,
    },
    {
        "name": "IndianOil CNG Station - Buita (Budge Budge)",
        "address": "Ground Floor, Buita, South, Nischintapur, Budge Budge, South 24 Parganas 700137",
        "city": "Budge Budge",
        "state": "West Bengal",
        "latitude": 22.4599,
        "longitude": 88.1715,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 60,
    },
    {
        "name": "IndianOil CNG Station - Chakbagi (Bishnupur)",
        "address": "Ground Floor, Chakbagi, Bishnupur, Andharmanik, South 24 Parganas 743503",
        "city": "Bishnupur",
        "state": "West Bengal",
        "latitude": 22.3870,
        "longitude": 88.2746,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 65,
    },
    {
        "name": "IndianOil CNG Station - Paschim Bibipur (Basirhat)",
        "address": "Ground Floor, Paschim Bibipur, Basirhat, Matia, North 24 Parganas 743428",
        "city": "Basirhat",
        "state": "West Bengal",
        "latitude": 22.6931,
        "longitude": 88.7444,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 2,
        "active_dispensers": 2,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 70,
    },
    {
        "name": "IndianOil CNG Station - Sarisha (Diamond Harbour)",
        "address": "Sarisha, Diamond Harbour, Abdalpur, Nabasan, South 24 Parganas 743368",
        "city": "Diamond Harbour",
        "state": "West Bengal",
        "latitude": 22.2560,
        "longitude": 88.1908,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 55,
    },
    {
        "name": "IndianOil CNG Station - SWAGAT (Kolaghat)",
        "address": "Kharisha, NH 6, Kolaghat, Purba Medinipur, West Bengal 721171",
        "city": "Kolaghat",
        "state": "West Bengal",
        "latitude": 22.4371,
        "longitude": 87.8573,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 35,
    },
    {
        "name": "IndianOil CNG Station - Station Bazar (Panskura)",
        "address": "Station Bazar, Panskura, Bara, Gokul Nagar, Purba Medinipur 721152",
        "city": "Panskura",
        "state": "West Bengal",
        "latitude": 22.3919,
        "longitude": 87.7402,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 45,
    },
    {
        "name": "IndianOil CNG Station - Kantali (Kamarpukur)",
        "address": "Lock No 1007, Kantali, Kamarpukur, Hooghly, West Bengal 712612",
        "city": "Kamarpukur",
        "state": "West Bengal",
        "latitude": 22.8931,
        "longitude": 87.6789,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 50,
    },
    {
        "name": "IndianOil CNG Station - Kandorsona (Saktigarh)",
        "address": "NH 2, Kandorsona, Saktigarh, Purba Bardhaman, West Bengal 713149",
        "city": "Saktigarh",
        "state": "West Bengal",
        "latitude": 23.2119,
        "longitude": 87.9421,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 105.0,
        "minutes_ago": 40,
    },
    {
        "name": "IndianOil CNG Station - Fagupur (Bardhaman)",
        "address": "Near Bus Stand, Fagupur, Nababhat, Bardhaman, West Bengal 713104",
        "city": "Bardhaman",
        "state": "West Bengal",
        "latitude": 23.2671,
        "longitude": 87.8275,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 35,
    },
    {
        "name": "CNG Station - Panagarh (IndianOil - Adani Gas)",
        "address": "Sonai, Kanksa, Panagarh, Paschim Bardhaman, West Bengal 713148",
        "city": "Panagarh",
        "state": "West Bengal",
        "latitude": 23.4590,
        "longitude": 87.4657,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 104.0,
        "minutes_ago": 30,
    },
    {
        "name": "IndianOil CNG Station - Durgapur Station Road",
        "address": "Lock 11006, Durgapur Station Road, Railway Ground, Durgapur 713201",
        "city": "Durgapur",
        "state": "West Bengal",
        "latitude": 23.4924,
        "longitude": 87.3173,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 42,
    },
    {
        "name": "IndianOil CNG Station - Adani Gas (City Center, Durgapur)",
        "address": "G8W6+XCM, Kabiguru Sarani, City Center, Durgapur, West Bengal 713216",
        "city": "Durgapur",
        "state": "West Bengal",
        "latitude": 23.5475,
        "longitude": 87.3109,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 25,
    },
    {
        "name": "IndianOil CNG Station - Kanyapur (Asansol)",
        "address": "NH 2 Bypass, Kanyapur, Asansol, Paschim Bardhaman, West Bengal 713305",
        "city": "Asansol",
        "state": "West Bengal",
        "latitude": 23.7162,
        "longitude": 86.9531,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 38,
    },
    {
        "name": "IndianOil CNG Station - Chak Dola (Jamuria)",
        "address": "Chak Dola, Jamuria Rd, Bahadurpur, Paschim Bardhaman, West Bengal 713336",
        "city": "Jamuria",
        "state": "West Bengal",
        "latitude": 23.7025,
        "longitude": 87.0810,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": None,
        "queue_level": "unknown",
        "estimated_wait_minutes": None,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 103.0,
        "minutes_ago": 52,
    },
    # Mumbai (Mahanagar Gas Limited & OMC Partner Stations)
    {
        "name": "IOCL Petrol Pump (MGL CNG) - BKC Bandra East",
        "address": "C-50, G-Block, Bandra Kurla Complex, Bandra East, Mumbai 400051",
        "city": "Mumbai",
        "state": "Maharashtra",
        "latitude": 19.0653,
        "longitude": 72.8681,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": 3,
        "queue_level": "low",
        "estimated_wait_minutes": 8,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 6,
        "cng_price_per_kg": 91.5,
        "minutes_ago": 10,
    },
    {
        "name": "Marol Naka HP Petrol Pump (MGL CNG) - Andheri East",
        "address": "Andheri-Kurla Rd, Navpada, Marol, Andheri East, Mumbai 400059",
        "city": "Mumbai",
        "state": "Maharashtra",
        "latitude": 19.1192,
        "longitude": 72.8826,
        "operational_status": "open",
        "opening_hours": "24 Hours",
        "queue_length": 8,
        "queue_level": "moderate",
        "estimated_wait_minutes": 19,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 6,
        "active_dispensers": 5,
        "cng_price_per_kg": 91.5,
        "minutes_ago": 15,
    },
    {
        "name": "MGL CNG Station - Sion-Trombay Road",
        "address": "Sion-Trombay Rd, Near Everard Nagar, Sion, Mumbai 400022",
        "city": "Mumbai",
        "state": "Maharashtra",
        "latitude": 19.0468,
        "longitude": 72.8742,
        "operational_status": "low_pressure",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": 12,
        "queue_level": "high",
        "estimated_wait_minutes": 29,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 3,
        "cng_price_per_kg": 91.5,
        "minutes_ago": 21,
    },
    {
        "name": "MGL CNG Outlet - Dadar West",
        "address": "Near Senapati Bapat Marg, Dadar West, Mumbai 400028",
        "city": "Mumbai",
        "state": "Maharashtra",
        "latitude": 19.0195,
        "longitude": 72.8397,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 11:00 PM",
        "queue_length": 5,
        "queue_level": "moderate",
        "estimated_wait_minutes": 13,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": True,
        "verification_status": "verified",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 91.5,
        "minutes_ago": 28,
    },
    {
        "name": "JVLR Partner CNG Station (MGL) - Powai",
        "address": "Adi Shankaracharya Marg, Jogeshwari-Vikhroli Link Rd, Powai, Mumbai 400076",
        "city": "Mumbai",
        "state": "Maharashtra",
        "latitude": 19.1246,
        "longitude": 72.9052,
        "operational_status": "open",
        "opening_hours": "06:00 AM - 10:30 PM",
        "queue_length": 4,
        "queue_level": "low",
        "estimated_wait_minutes": 10,
        "wait_is_predicted": True,
        "data_source": "demo_seed",
        "is_verified": False,
        "verification_status": "pending",
        "is_demo": False,
        "dispenser_count": 4,
        "active_dispensers": 4,
        "cng_price_per_kg": 91.5,
        "minutes_ago": 42,
    },
]

LEGACY_DEMO_NAMES = {
    "Mahanagar Green CNG Hub - Bandra Kurla",
    "Western Express Eco CNG Pump - Andheri",
    "Sion Highway Fleet CNG Station",
    "Powai Lakefront CNG Point",
    "Dadar TT Commercial Refuel Centre",
    "Thane Ghodbunder Fast-Fill CNG",
    "Vashi Palm Beach CNG Outlet (Demo Unverified)",
    "Goregaon Film City Link CNG (Demo Unverified)",
    "Bengal Gas CNG Hub - Bally / Belur (Demo)",
    "Dankuni NH-19 Highway CNG Station (Demo)",
    "Dum Dum Airport Corridor CNG Point (Demo)",
    "Salt Lake Sector V Fleet CNG (Demo)",
    "Howrah Bridge Approach CNG Outlet (Demo Unverified)",
}


def _create_station_analytics(station_id: int, factor: float = 1.0):
    hourly_buckets = [
        ("06:00", 3.2, 8.0, 98.0, 4),
        ("09:00", 8.5, 19.0, 96.0, 11),
        ("12:00", 6.0, 14.0, 99.0, 8),
        ("15:00", 5.2, 12.0, 97.0, 7),
        ("18:00", 11.4, 27.0, 92.0, 15),
        ("21:00", 7.8, 17.0, 95.0, 10),
    ]
    for hour_label, q, w, avail, rcount in hourly_buckets:
        db.session.add(
            StationAnalytic(
                station_id=station_id,
                date_label="7-Day Sample Avg",
                hour_bucket=hour_label,
                avg_queue_length=round(q * factor, 1),
                avg_wait_minutes=round(w * factor, 1),
                availability_pct=avail,
                reports_count=rcount,
                is_demo=True,
            )
        )


def seed_database():
    """Populate initial users and real station catalog if database is empty."""
    if User.query.first() is not None:
        return

    now = datetime.now(timezone.utc)

    driver = User(
        name="Debjit Hazra",
        email="driver@smartcng.demo",
        phone="+91 98200 11223",
        password_hash=hash_password("Driver@123"),
        role="driver",
        vehicle_number="MH-01-DK-4821",
        vehicle_type="Ola / Uber Commercial Cab",
        subscription_tier="free",
    )
    premium_driver = User(
        name="Debjit Hazra",
        email="premium@smartcng.demo",
        phone="+91 98200 44556",
        password_hash=hash_password("Premium@123"),
        role="driver",
        vehicle_number="WB-02-CP-7910",
        vehicle_type="Fleet Ertiga CNG",
        subscription_tier="premium",
    )
    operator = User(
        name="Debjit Hazra",
        email="operator@smartcng.demo",
        phone="+91 98201 77889",
        password_hash=hash_password("Operator@123"),
        role="operator",
        vehicle_type="Station Manager",
        subscription_tier="premium",
    )
    admin = User(
        name="Debjit Hazra",
        email="admin@smartcng.demo",
        phone="+91 98200 00030",
        password_hash=hash_password("Admin@123"),
        role="admin",
        vehicle_type="Platform Administrator",
        subscription_tier="premium",
    )

    db.session.add_all([driver, premium_driver, operator, admin])
    db.session.flush()

    db.session.add_all(
        [
            Subscription(
                user_id=driver.id,
                plan="free",
                status="active",
                payment_provider="demo",
                pricing_note="Free Tier",
            ),
            Subscription(
                user_id=premium_driver.id,
                plan="premium",
                status="active",
                payment_provider="demo",
                payment_reference="DEMO-SUB-1002",
                pricing_note="₹10/month (Demo Pre-Seeded)",
                expires_at=now + timedelta(days=30),
            ),
        ]
    )

    stations = []
    for item in REAL_STATIONS_CATALOG:
        payload = {k: v for k, v in item.items() if k != "minutes_ago"}
        payload["last_updated_at"] = now - timedelta(minutes=item["minutes_ago"])
        st = Station(**payload)
        db.session.add(st)
        stations.append(st)

    db.session.flush()

    # Assign operator to Bally (0) and BKC (7)
    db.session.add_all(
        [
            StationOperator(
                user_id=operator.id,
                station_id=stations[0].id,
                license_number="BGCL-OP-2026-014",
                is_primary=True,
            ),
            StationOperator(
                user_id=operator.id,
                station_id=stations[7].id,
                license_number="MGL-OP-2026-029",
                is_primary=True,
            ),
        ]
    )

    db.session.add_all(
        [
            StationVerification(
                station_id=stations[0].id,
                submitted_by_id=operator.id,
                reviewed_by_id=admin.id,
                status="approved",
                document_ref="BGCL-IOCL-BALLY-2026",
                notes="NH 2 Bypass Bally IOCL Diesofill CNG station.",
                review_notes="Verified address and GPS coordinates.",
                reviewed_at=now - timedelta(days=5),
            ),
            StationVerification(
                station_id=stations[11].id,
                submitted_by_id=operator.id,
                status="pending",
                document_ref="MGL-POWAI-JVLR-REQ",
                notes="Awaiting operator confirmation of dispenser count.",
            ),
        ]
    )

    db.session.add_all(
        [
            DriverReport(
                station_id=stations[0].id,
                user_id=driver.id,
                reported_status="open",
                queue_length=4,
                estimated_wait_minutes=10,
                service_disruption=False,
                comment="Steady queue on NH-2 Bally bypass, all nozzles active.",
                report_source="driver",
                validation_status="validated",
                upvotes=5,
                created_at=now - timedelta(minutes=11),
                expires_at=now + timedelta(minutes=79),
            ),
            DriverReport(
                station_id=stations[4].id,
                user_id=premium_driver.id,
                reported_status="open",
                queue_length=3,
                estimated_wait_minutes=8,
                service_disruption=False,
                comment="Quick fill at Debi CNG Salt Lake Sector 1.",
                report_source="driver",
                validation_status="active",
                upvotes=4,
                created_at=now - timedelta(minutes=14),
                expires_at=now + timedelta(minutes=76),
            ),
            DriverReport(
                station_id=stations[5].id,
                user_id=driver.id,
                reported_status="low_pressure",
                queue_length=10,
                estimated_wait_minutes=25,
                service_disruption=True,
                disruption_note="Slow compressor refill rate reported",
                comment="Kankurgachi CIT Rd pump experiencing slightly slower pressure.",
                report_source="driver",
                validation_status="active",
                upvotes=3,
                created_at=now - timedelta(minutes=32),
                expires_at=now + timedelta(minutes=58),
            ),
            DriverReport(
                station_id=stations[7].id,
                user_id=operator.id,
                reported_status="open",
                queue_length=3,
                estimated_wait_minutes=8,
                service_disruption=False,
                comment="BKC G-Block bays operating smoothly.",
                report_source="operator",
                validation_status="validated",
                upvotes=6,
                created_at=now - timedelta(minutes=10),
                expires_at=now + timedelta(minutes=230),
            ),
        ]
    )

    db.session.add_all(
        [
            FavouriteStation(user_id=driver.id, station_id=stations[0].id),
            FavouriteStation(user_id=driver.id, station_id=stations[4].id),
            FavouriteStation(user_id=premium_driver.id, station_id=stations[6].id),
        ]
    )

    db.session.add_all(
        [
            Notification(
                user_id=driver.id,
                title="Low Pressure Alert: Kankurgachi",
                message="Drivers reported slower pressure at Superway Service Station, Kankurgachi (~25m est. wait).",
                category="alert",
            ),
            Notification(
                user_id=admin.id,
                title="1 Station Verification Pending",
                message="JVLR Partner CNG Station (MGL) - Powai awaits admin verification.",
                category="verification",
            ),
        ]
    )

    for idx, st in enumerate(stations):
        _create_station_analytics(st.id, factor=0.8 + (idx % 4) * 0.12)

    db.session.commit()


def ensure_regional_demo_stations():
    """
    Upgrade any existing SQLite DB from legacy fictional '(Demo)' stations to the
    real BGCL / MGL / OMC station catalog without deleting user accounts.
    """
    now = datetime.now(timezone.utc)

    # Ensure all demo account names are set to Debjit Hazra in existing DBs
    demo_emails = [
        "driver@smartcng.demo",
        "premium@smartcng.demo",
        "operator@smartcng.demo",
        "admin@smartcng.demo",
    ]
    for u in User.query.filter(User.email.in_(demo_emails)).all():
        if u.name != "Debjit Hazra":
            u.name = "Debjit Hazra"

    # Remove legacy fictional stations if present
    legacy = Station.query.filter(Station.name.in_(LEGACY_DEMO_NAMES)).all()
    for old_st in legacy:
        db.session.delete(old_st)
    if legacy:
        db.session.flush()

    added = []
    for idx, item in enumerate(REAL_STATIONS_CATALOG):
        existing = Station.query.filter_by(name=item["name"]).first()
        is_kolkata = item["state"] == "West Bengal"
        default_phone = "1800 102 0526" if is_kolkata else "1800 266 9944"
        default_facilities = "Digital Tyre Air,UPI Payment,Drinking Water,PUC Facility"
        default_type = "Mother Station" if idx in (0, 6, 7) else "Online"
        default_pressure = "Low" if item["operational_status"] == "low_pressure" else "Normal"

        if existing:
            if existing.cng_price_per_kg is None:
                existing.cng_price_per_kg = item["cng_price_per_kg"]
            if not existing.phone:
                existing.phone = default_phone
            if not existing.facilities:
                existing.facilities = default_facilities
            if not existing.station_type:
                existing.station_type = default_type
            if not existing.reported_pressure:
                existing.reported_pressure = default_pressure
            if existing.navigation_count == 0:
                existing.navigation_count = 18 + (idx * 7)
        else:
            payload = {k: v for k, v in item.items() if k != "minutes_ago"}
            payload["last_updated_at"] = now - timedelta(minutes=item["minutes_ago"])
            payload["phone"] = default_phone
            payload["facilities"] = default_facilities
            payload["station_type"] = default_type
            payload["reported_pressure"] = default_pressure
            payload["navigation_count"] = 18 + (idx * 7)
            st = Station(**payload)
            db.session.add(st)
            added.append((idx, st))

    db.session.flush()

    # Seed initial community reviews & chat if empty
    driver = User.query.filter_by(email="driver@smartcng.demo").first()
    premium_driver = User.query.filter_by(email="premium@smartcng.demo").first()
    if driver and StationReview.query.count() == 0:
        all_st = Station.query.all()
        sample_reviews = [
            (0, driver.id, 5, "Fast-moving CNG lane on NH-2 Bally bypass. Digital tyre air and UPI available."),
            (0, premium_driver.id if premium_driver else driver.id, 4, "Good pressure most of the day; slight cab rush around 6 PM."),
            (3, driver.id, 4, "Convenient Belgachia pump with drinking water and PUC counter."),
            (3, premium_driver.id if premium_driver else driver.id, 5, "Helpful staff and organized queue lane."),
            (4, driver.id, 5, "Clean Sector 1 pump, very quick turnaround for cabs."),
            (7, driver.id, 4, "24/7 BKC station with 6 dispensers. Smooth overnight refuelling."),
        ]
        for st_idx, uid, rating, comment in sample_reviews:
            if st_idx < len(all_st):
                db.session.add(
                    StationReview(
                        station_id=all_st[st_idx].id,
                        user_id=uid,
                        rating=rating,
                        comment=comment,
                    )
                )

    if driver and StationChatMessage.query.count() == 0:
        all_st = Station.query.all()
        for st in all_st[:5]:
            db.session.add(
                StationChatMessage(
                    station_id=st.id,
                    user_id=driver.id,
                    message="Reached the lane—dispensers are running normally right now.",
                )
            )

    if added:
        db.session.flush()
        for idx, st in added:
            _create_station_analytics(st.id, factor=0.8 + (idx % 4) * 0.12)

        # Ensure operator@smartcng.demo has at least one assigned station
        operator = User.query.filter_by(email="operator@smartcng.demo").first()
        if operator and StationOperator.query.filter_by(user_id=operator.id).count() == 0:
            first_st = Station.query.first()
            if first_st:
                db.session.add(
                    StationOperator(
                        user_id=operator.id,
                        station_id=first_st.id,
                        license_number="BGCL-OP-2026-014",
                        is_primary=True,
                    )
                )

    db.session.commit()
