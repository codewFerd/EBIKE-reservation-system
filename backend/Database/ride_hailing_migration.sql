-- Complete EBIKE Ride-Hailing database schema for a fresh ebike_db installation.
-- Run this one file in MySQL/MariaDB. Back up an existing database before rerunning it.
CREATE DATABASE IF NOT EXISTS ebike_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE ebike_db;

-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 07, 2026 at 07:21 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ebike_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `reservation_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` varchar(50) NOT NULL,
  `payment_status` enum('pending','paid','failed') NOT NULL DEFAULT 'pending',
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reservations`
--

CREATE TABLE `reservations` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `vehicle_id` int(11) NOT NULL,
  `pickup_location` varchar(255) NOT NULL,
  `destination` varchar(255) NOT NULL,
  `passengers` int(11) NOT NULL DEFAULT 1,
  `start_datetime` datetime NOT NULL,
  `end_datetime` datetime NOT NULL,
  `total_price` decimal(10,2) NOT NULL,
  `status` enum('pending','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reservations`
--

INSERT INTO `reservations` (`id`, `user_id`, `vehicle_id`, `pickup_location`, `destination`, `passengers`, `start_datetime`, `end_datetime`, `total_price`, `status`, `created_at`) VALUES
(1, 3, 1, 'za', 'zs', 2, '2026-11-11 08:00:00', '2026-11-11 09:00:00', 100.00, 'cancelled', '2026-11-11 15:15:40'),
(2, 4, 1, 'lpo', 'plo', 2, '2026-11-11 08:00:00', '2026-11-11 09:00:00', 100.00, 'cancelled', '2026-11-11 15:22:46'),
(3, 4, 2, 'putik', 'boalan', 2, '2026-11-11 08:00:00', '2026-11-11 09:00:00', 120.00, 'cancelled', '2026-11-11 15:51:51');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `fullname` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('customer','admin') NOT NULL DEFAULT 'customer',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `fullname`, `email`, `password`, `role`, `created_at`) VALUES
(1, 'Test Rider', 'testrider@example.com', '$2b$10$n6DrKUacVa.dQY.z2ZRj8uLQ3POJCq.8YiZwOxpYXowOkiIWHp6Sa', 'customer', '2026-11-09 11:26:29'),
(2, 'mkjj njl', 'mkjo@gmail.com', '$2b$10$6bVkUzHDkoMGSLtU7eJRb.nxDJVeI9UygDJyaX289xwp0RFDyr8X6', 'customer', '2026-11-11 14:07:27'),
(3, 'ddjjd', 'mdksl@gmail.com', '$2b$10$voOVhMZPsjXHIkLlzR21VeyAekvAM69F7GnuwebYs/GhNYtv.4TbG', 'customer', '2026-11-11 15:14:52'),
(4, 'lbujvu', 'juvl@gmail.com', '$2b$10$t2KsadoMCu3cht7P6wNUxOXByHY1pmlkEGwplx8jxFdFJOKN3PtrC', 'customer', '2026-11-11 15:22:21');

-- --------------------------------------------------------

--
-- Table structure for table `vehicles`
--

CREATE TABLE `vehicles` (
  `id` int(11) NOT NULL,
  `vehicle_name` varchar(100) NOT NULL,
  `vehicle_type` varchar(50) NOT NULL,
  `price_per_hour` decimal(10,2) NOT NULL,
  `status` enum('available','rented','maintenance') DEFAULT 'available'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `vehicles`
--

INSERT INTO `vehicles` (`id`, `vehicle_name`, `vehicle_type`, `price_per_hour`, `status`) VALUES
(1, 'Eco Rider', 'Electric Bike', 100.00, 'available'),
(2, 'City Cruiser', 'Electric Bike', 120.00, 'available'),
(3, 'Speed Rider', 'Electric Bike', 150.00, 'available'),
(4, 'Urban Explorer', 'Electric Bike', 130.00, 'available');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `reservation_id` (`reservation_id`);

--
-- Indexes for table `reservations`
--
ALTER TABLE `reservations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `vehicle_id` (`vehicle_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `vehicles`
--
ALTER TABLE `vehicles`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reservations`
--
ALTER TABLE `reservations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `vehicles`
--
ALTER TABLE `vehicles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`);

--
-- Constraints for table `reservations`
--
ALTER TABLE `reservations`
  ADD CONSTRAINT `reservations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `reservations_ibfk_2` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;



-- Ride-hailing extensions
ALTER TABLE users
  MODIFY role enum('customer','driver','admin') NOT NULL DEFAULT 'customer';

CREATE TABLE IF NOT EXISTS drivers (
  id int NOT NULL AUTO_INCREMENT,
  user_id int NOT NULL,
  phone varchar(30) NOT NULL DEFAULT '',
  license_number varchar(100) NOT NULL DEFAULT '',
  verification_status enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  availability_status enum('available','busy','offline','pending_approval','suspended') NOT NULL DEFAULT 'pending_approval',
  is_online tinyint(1) NOT NULL DEFAULT 0,
  profile_bio varchar(500) NOT NULL DEFAULT '',
  rating_avg decimal(3,2) NOT NULL DEFAULT 0,
  total_rides int NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT current_timestamp(),
  updated_at timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (id),
  UNIQUE KEY drivers_user_id_unique (user_id),
  KEY drivers_availability_idx (availability_status, verification_status, is_online),
  CONSTRAINT drivers_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS driver_id int NULL AFTER id,
  ADD KEY IF NOT EXISTS vehicles_driver_idx (driver_id),
  ADD CONSTRAINT vehicles_driver_fk FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE SET NULL;

ALTER TABLE reservations
  MODIFY status enum('pending','confirmed','requested','accepted','arriving','in_progress','completed','cancelled','rejected') NOT NULL DEFAULT 'requested',
  ADD COLUMN IF NOT EXISTS driver_id int NULL AFTER vehicle_id,
  ADD COLUMN IF NOT EXISTS requested_at datetime NULL AFTER created_at,
  ADD COLUMN IF NOT EXISTS accepted_at datetime NULL AFTER requested_at,
  ADD COLUMN IF NOT EXISTS started_at datetime NULL AFTER accepted_at,
  ADD COLUMN IF NOT EXISTS completed_at datetime NULL AFTER started_at,
  ADD COLUMN IF NOT EXISTS cancelled_at datetime NULL AFTER completed_at,
  ADD COLUMN IF NOT EXISTS cancellation_reason varchar(255) NULL AFTER cancelled_at,
  ADD KEY IF NOT EXISTS reservations_driver_idx (driver_id, status, start_datetime, end_datetime),
  ADD CONSTRAINT reservations_driver_fk FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE SET NULL;

UPDATE reservations SET status = 'requested' WHERE status = 'pending';
UPDATE reservations SET status = 'accepted' WHERE status = 'confirmed';
UPDATE reservations SET requested_at = created_at WHERE requested_at IS NULL;

CREATE TABLE IF NOT EXISTS ride_driver_rejections (
  id int NOT NULL AUTO_INCREMENT,
  reservation_id int NOT NULL,
  driver_id int NOT NULL,
  reason varchar(255) NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (id),
  UNIQUE KEY ride_rejection_unique (reservation_id, driver_id),
  CONSTRAINT rejection_reservation_fk FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  CONSTRAINT rejection_driver_fk FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS ride_ratings (
  id int NOT NULL AUTO_INCREMENT,
  reservation_id int NOT NULL,
  customer_id int NOT NULL,
  driver_id int NOT NULL,
  rating tinyint NOT NULL,
  feedback varchar(500) NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (id),
  UNIQUE KEY ride_rating_unique (reservation_id),
  KEY ride_rating_driver_idx (driver_id),
  CONSTRAINT rating_reservation_fk FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  CONSTRAINT rating_customer_fk FOREIGN KEY (customer_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT rating_driver_fk FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Existing vehicle rows remain usable as the driver's assigned EBIKE records.

