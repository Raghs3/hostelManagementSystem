-- MySQL dump 10.13  Distrib 9.3.0, for Win64 (x86_64)
--
-- Host: localhost    Database: hosteldb
-- ------------------------------------------------------
-- Server version	9.3.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `allotment`
--

DROP TABLE IF EXISTS `allotment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `allotment` (
  `allotment_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `room_id` int NOT NULL,
  `start_date` date NOT NULL DEFAULT (curdate()),
  `end_date` date DEFAULT NULL,
  PRIMARY KEY (`allotment_id`),
  KEY `student_id` (`student_id`),
  KEY `room_id` (`room_id`),
  CONSTRAINT `allotment_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`),
  CONSTRAINT `allotment_ibfk_2` FOREIGN KEY (`room_id`) REFERENCES `room` (`room_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `allotment`
--

LOCK TABLES `allotment` WRITE;
/*!40000 ALTER TABLE `allotment` DISABLE KEYS */;
INSERT INTO `allotment` VALUES (1,1,1,'2025-01-10',NULL),(2,2,1,'2025-01-10',NULL),(3,3,2,'2025-01-11',NULL),(4,4,2,'2025-01-11',NULL),(5,5,3,'2025-01-12',NULL),(6,6,3,'2025-01-12',NULL),(7,7,3,'2025-01-12',NULL),(8,8,4,'2025-01-13',NULL),(9,9,4,'2025-01-13',NULL),(10,10,5,'2025-01-14',NULL),(11,11,6,'2025-01-14',NULL),(12,12,6,'2025-01-14',NULL),(13,13,7,'2025-01-15',NULL),(14,14,7,'2025-01-15',NULL),(15,15,8,'2025-01-16',NULL),(16,16,8,'2025-01-16',NULL),(17,17,8,'2025-01-16',NULL),(18,18,9,'2025-01-17',NULL),(19,19,10,'2025-01-17',NULL),(20,20,10,'2025-01-17',NULL);
/*!40000 ALTER TABLE `allotment` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_allotment_before_insert` BEFORE INSERT ON `allotment` FOR EACH ROW BEGIN
    DECLARE active_cnt INT DEFAULT 0;
    DECLARE occ INT DEFAULT 0;
    DECLARE cap INT DEFAULT 0;

    SELECT COUNT(*) INTO active_cnt
    FROM Allotment
    WHERE student_id = NEW.student_id AND end_date IS NULL;

    IF active_cnt > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already has an active allotment';
    END IF;

    SELECT COUNT(*) INTO occ
    FROM Allotment
    WHERE room_id = NEW.room_id AND end_date IS NULL;

    SELECT capacity INTO cap FROM Room WHERE room_id = NEW.room_id;

    IF occ >= cap THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity full';
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_allotment_after_insert` AFTER INSERT ON `allotment` FOR EACH ROW BEGIN
    DECLARE occ INT DEFAULT 0;
    DECLARE cap INT DEFAULT 0;

    SELECT COUNT(*) INTO occ 
    FROM Allotment 
    WHERE room_id = NEW.room_id AND end_date IS NULL;

    SELECT capacity INTO cap FROM Room WHERE room_id = NEW.room_id;

    UPDATE Room 
    SET status = IF(occ < cap, 'available', 'occupied')
    WHERE room_id = NEW.room_id;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_allotment_after_update` AFTER UPDATE ON `allotment` FOR EACH ROW BEGIN
    DECLARE occ_old INT DEFAULT 0;
    DECLARE cap_old INT DEFAULT 0;
    DECLARE occ_new INT DEFAULT 0;
    DECLARE cap_new INT DEFAULT 0;

    IF (OLD.end_date IS NULL AND NEW.end_date IS NOT NULL) 
       OR (OLD.room_id <> NEW.room_id) THEN

        -- Old room status update
        IF OLD.room_id IS NOT NULL THEN
            SELECT COUNT(*) INTO occ_old 
            FROM Allotment 
            WHERE room_id = OLD.room_id AND end_date IS NULL;

            SELECT capacity INTO cap_old FROM Room WHERE room_id = OLD.room_id;

            UPDATE Room 
            SET status = IF(occ_old < cap_old, 'available', 'occupied') 
            WHERE room_id = OLD.room_id;
        END IF;

        -- New room status update
        IF OLD.room_id <> NEW.room_id THEN
            SELECT COUNT(*) INTO occ_new 
            FROM Allotment 
            WHERE room_id = NEW.room_id AND end_date IS NULL;

            SELECT capacity INTO cap_new FROM Room WHERE room_id = NEW.room_id;

            UPDATE Room 
            SET status = IF(occ_new < cap_new, 'available', 'occupied') 
            WHERE room_id = NEW.room_id;
        END IF;
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_allotment_after_delete` AFTER DELETE ON `allotment` FOR EACH ROW BEGIN
    DECLARE occ INT DEFAULT 0;
    DECLARE cap INT DEFAULT 0;

    SELECT COUNT(*) INTO occ 
    FROM Allotment 
    WHERE room_id = OLD.room_id AND end_date IS NULL;

    SELECT capacity INTO cap FROM Room WHERE room_id = OLD.room_id;

    UPDATE Room 
    SET status = IF(occ < cap, 'available', 'occupied') 
    WHERE room_id = OLD.room_id;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `complaint_box`
--

DROP TABLE IF EXISTS `complaint_box`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `complaint_box` (
  `complaint_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int DEFAULT NULL,
  `complaint_text` text NOT NULL,
  `status` enum('Pending','Resolved') DEFAULT 'Pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaint_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `complaint_box_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `complaint_box`
--

LOCK TABLES `complaint_box` WRITE;
/*!40000 ALTER TABLE `complaint_box` DISABLE KEYS */;
INSERT INTO `complaint_box` VALUES (1,2,'Water leakage in bathroom','Pending','2025-09-10 14:26:03'),(2,5,'Mess food quality needs improvement','Pending','2025-09-10 14:26:03'),(3,10,'Wi-Fi not working in Room 5','Pending','2025-09-10 14:26:03'),(4,13,'Fan is broken in Room 7','Pending','2025-09-10 14:26:03'),(5,18,'Electricity issue in Room 9','Pending','2025-09-10 14:26:03');
/*!40000 ALTER TABLE `complaint_box` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_complaint_before_insert` BEFORE INSERT ON `complaint_box` FOR EACH ROW BEGIN
    IF NEW.status IS NULL THEN
        SET NEW.status = 'Pending';
    END IF;
    IF NEW.created_at IS NULL THEN
        SET NEW.created_at = CURRENT_TIMESTAMP;
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `hostel_fees`
--

DROP TABLE IF EXISTS `hostel_fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hostel_fees` (
  `fee_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `due_date` date NOT NULL,
  `payment_status` enum('Pending','Paid') DEFAULT 'Pending',
  `email_sent` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`fee_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `hostel_fees_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hostel_fees`
--

LOCK TABLES `hostel_fees` WRITE;
/*!40000 ALTER TABLE `hostel_fees` DISABLE KEYS */;
INSERT INTO `hostel_fees` VALUES (1,1,12000.00,'2025-09-30','Pending',0),(2,2,12000.00,'2025-09-30','Paid',0),(3,3,12000.00,'2025-09-30','Pending',0),(4,4,12000.00,'2025-09-30','Pending',0),(5,5,12000.00,'2025-09-30','Paid',0);
/*!40000 ALTER TABLE `hostel_fees` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_hostelfee_after_insert` AFTER INSERT ON `hostel_fees` FOR EACH ROW BEGIN
    IF NEW.payment_status = 'Pending' THEN
        INSERT INTO Notifications (student_id, message)
        VALUES (
            NEW.student_id, 
            CONCAT('Hostel fee of Rs', NEW.amount, ' is pending. Due on ', DATE_FORMAT(NEW.due_date, '%Y-%m-%d'))
        );
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `mess_attendance`
--

DROP TABLE IF EXISTS `mess_attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mess_attendance` (
  `attendance_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int DEFAULT NULL,
  `att_date` date NOT NULL,
  `meal_type` enum('Breakfast','Lunch','Dinner') DEFAULT NULL,
  `status` enum('Present','Absent') DEFAULT 'Present',
  PRIMARY KEY (`attendance_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `mess_attendance_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mess_attendance`
--

LOCK TABLES `mess_attendance` WRITE;
/*!40000 ALTER TABLE `mess_attendance` DISABLE KEYS */;
INSERT INTO `mess_attendance` VALUES (1,1,'2025-09-01','Breakfast','Present'),(2,1,'2025-09-01','Dinner','Present'),(3,2,'2025-09-01','Lunch','Present'),(4,3,'2025-09-02','Breakfast','Absent'),(5,4,'2025-09-02','Lunch','Present'),(6,5,'2025-09-02','Dinner','Present'),(7,6,'2025-09-03','Breakfast','Present'),(8,7,'2025-09-03','Lunch','Present'),(9,8,'2025-09-03','Dinner','Present'),(10,9,'2025-09-04','Breakfast','Present');
/*!40000 ALTER TABLE `mess_attendance` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_mess_attendance_after_insert` AFTER INSERT ON `mess_attendance` FOR EACH ROW BEGIN
    DECLARE price DECIMAL(10,2) DEFAULT 0.00;
    DECLARE bill_month DATE;

    IF NEW.status = 'Present' THEN
        SELECT p.price INTO price 
        FROM Mess_Pricing p 
        WHERE p.meal_type = NEW.meal_type;

        SET bill_month = DATE_FORMAT(NEW.att_date, '%Y-%m-01');

        INSERT INTO Mess_Fees (student_id, billing_month, amount, payment_status)
        VALUES (NEW.student_id, bill_month, price, 'Pending')
        ON DUPLICATE KEY UPDATE amount = amount + price;
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `mess_fees`
--

DROP TABLE IF EXISTS `mess_fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mess_fees` (
  `fee_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int DEFAULT NULL,
  `billing_month` date NOT NULL,
  `amount` decimal(10,2) DEFAULT '0.00',
  `payment_status` enum('Pending','Paid') DEFAULT 'Pending',
  `email_sent` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`fee_id`),
  UNIQUE KEY `uq_fee` (`student_id`,`billing_month`),
  CONSTRAINT `mess_fees_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mess_fees`
--

LOCK TABLES `mess_fees` WRITE;
/*!40000 ALTER TABLE `mess_fees` DISABLE KEYS */;
INSERT INTO `mess_fees` VALUES (1,1,'2025-09-01',100.00,'Pending',0),(3,2,'2025-09-01',60.00,'Pending',0),(4,4,'2025-09-01',60.00,'Pending',0),(5,5,'2025-09-01',70.00,'Pending',0),(6,6,'2025-09-01',30.00,'Pending',0),(7,7,'2025-09-01',60.00,'Pending',0),(8,8,'2025-09-01',70.00,'Pending',0),(9,9,'2025-09-01',30.00,'Pending',0);
/*!40000 ALTER TABLE `mess_fees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `mess_pricing`
--

DROP TABLE IF EXISTS `mess_pricing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mess_pricing` (
  `meal_type` enum('Breakfast','Lunch','Dinner') NOT NULL,
  `price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`meal_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mess_pricing`
--

LOCK TABLES `mess_pricing` WRITE;
/*!40000 ALTER TABLE `mess_pricing` DISABLE KEYS */;
INSERT INTO `mess_pricing` VALUES ('Breakfast',30.00),('Lunch',60.00),('Dinner',70.00);
/*!40000 ALTER TABLE `mess_pricing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int DEFAULT NULL,
  `message` varchar(255) DEFAULT NULL,
  `type` varchar(50) DEFAULT 'info',
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` (`notification_id`,`student_id`,`message`,`type`,`is_read`,`created_at`) VALUES
(1,1,'Hostel fee of Rs12000.00 is pending. Due on 2025-09-30','info',0,'2025-09-10 14:26:03'),
(2,3,'Hostel fee of Rs12000.00 is pending. Due on 2025-09-30','info',0,'2025-09-10 14:26:03'),
(3,4,'Hostel fee of Rs12000.00 is pending. Due on 2025-09-30','info',0,'2025-09-10 14:26:03');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room`
--

DROP TABLE IF EXISTS `room`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room` (
  `room_id` int NOT NULL AUTO_INCREMENT,
  `capacity` int NOT NULL,
  `status` enum('available','occupied') DEFAULT 'available',
  PRIMARY KEY (`room_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room`
--

LOCK TABLES `room` WRITE;
/*!40000 ALTER TABLE `room` DISABLE KEYS */;
INSERT INTO `room` VALUES (1,2,'occupied'),(2,2,'occupied'),(3,3,'occupied'),(4,3,'available'),(5,1,'occupied'),(6,2,'occupied'),(7,2,'occupied'),(8,4,'available'),(9,1,'occupied'),(10,3,'available');
/*!40000 ALTER TABLE `room` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student`
--

DROP TABLE IF EXISTS `student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student` (
  `student_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `department` varchar(50) DEFAULT NULL,
  `year` int DEFAULT NULL,
  `username` varchar(50) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`student_id`),
  UNIQUE KEY `phone` (`phone`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student`
--

LOCK TABLES `student` WRITE;
/*!40000 ALTER TABLE `student` DISABLE KEYS */;
INSERT INTO `student` VALUES (1,'Amit Sharma','9876543201','amit.sharma@example.com','Computer Science',2,'student1','student123'),(2,'Riya Patel','9876543202','riya.patel@example.com','Electronics',1,'student2','student123'),(3,'Karan Verma','9876543203','karan.verma@example.com','Mechanical',3,'student3','student123'),(4,'Sneha Singh','9876543204','sneha.singh@example.com','Civil',2,'student4','student123'),(5,'Arjun Mehta','9876543205','arjun.mehta@example.com','IT',4,'student5','student123'),(6,'Priya Nair','9876543206','priya.nair@example.com','Computer Science',3,'student6','student123'),(7,'Rohit Gupta','9876543207','rohit.gupta@example.com','Electrical',2,'student7','student123'),(8,'Anjali Das','9876543208','anjali.das@example.com','Computer Science',1,'student8','student123'),(9,'Siddharth Rao','9876543209','siddharth.rao@example.com','Mechanical',4,'student9','student123'),(10,'Neha Kulkarni','9876543210','neha.kulkarni@example.com','Civil',3,'student10','student123'),(11,'Vikas Yadav','9876543211','vikas.yadav@example.com','Electronics',2,'student11','student123'),(12,'Shreya Jain','9876543212','shreya.jain@example.com','IT',1,'student12','student123'),(13,'Harsh Malhotra','9876543213','harsh.malhotra@example.com','Computer Science',4,'student13','student123'),(14,'Megha Iyer','9876543214','megha.iyer@example.com','Electrical',2,'student14','student123'),(15,'Nikhil Choudhary','9876543215','nikhil.choudhary@example.com','Civil',1,'student15','student123'),(16,'Pooja Deshmukh','9876543216','pooja.deshmukh@example.com','Mechanical',3,'student16','student123'),(17,'Aditya Joshi','9876543217','aditya.joshi@example.com','Computer Science',2,'student17','student123'),(18,'Isha Kapoor','9876543218','isha.kapoor@example.com','Electronics',4,'student18','student123'),(19,'Manish Tiwari','9876543219','manish.tiwari@example.com','IT',3,'student19','student123'),(20,'Komal Bansal','9876543220','komal.bansal@example.com','Civil',2,'student20','student123');
/*!40000 ALTER TABLE `student` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-09-10 20:16:32
