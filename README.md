# SDP II - Groep 1 Aalst - JavaScript

## Studenten

| Naam      | GitHub username                         |
| :-------- | :-------------------------------------- |
| Xander Lauwens | [xalonious](https://github.com/xalonious) |
| Hase van Berkel | [HasevanBerkel](https://github.com/HasevanBerkel)|
| Gerben Creten | [GerbenCreten](https://github.com/GerbenCreten) |

## Requirements

- [NodeJS v22 or higher](https://nodejs.org/)
- [Npm](https://www.npmjs.com/)
- [MySQL v8](https://dev.mysql.com/downloads/windows/installer/8.0.html) (no Oracle account needed, click the tiny link below the grey box)
- [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) (no Oracle account needed, click the tiny link below the grey box)

## Before starting/testing this project

Create a `.env` (development) or `.env.test` (testing) file with the following template.
Complete the environment variables with your secrets, credentials, etc.

```bash
NODE_ENV=development
DATABASE_URL=mysql://<USERNAME>:<PASSWORD>@localhost:3306/<DATABASE_NAME>
AUTH_JWT_SECRET=<YOUR-JWT-SECRET>
```

## Start this project

### Development

- Install all dependencies: `npm install`
- Make sure a `.env` exists (see above)
- Run the migrations: `npm run initdb`
- Start the development server: `npm run dev`

### Production

- Install all dependencies: `npm install`
- Make sure a `.env` exists (see above) or set the environment variables in your production environment
- Run the migrations: `npm run initdb`
- Build the project: `npm run build`
- Start the production server: `node build/src/index.ts`

## Test this project

This server will create the given database when the server is started.

- Install all dependencies: `npm install`
- Make sure `.env.test` exists (see above)
- Run the migrations: `npm run inittestdb`
- Run the tests: `npm run test`
  - This will start a new server for each test suite that runs, you won't see any output as logging is disabled to make output more clean.
  - The user suite will take 'long' (around 6s) to complete, this is normal as many cryptographic operations are being performed.
- Run the tests with coverage: `npm test:coverage`
  - This will generate a coverage report in the `__tests__/coverage` folder.
  - Open `__tests__/coverage/lcov-report/index.html` in your browser to see the coverage report.


# The DB code for mariaDB

the code for DB simulation
```mariaDB

DELIMITER $$
CREATE PROCEDURE UpdateDailyProduction()
BEGIN
    -- Ensure every machine has an entry for today, excluding machines with 'Stopped' status
    INSERT INTO DailyIndicators (date, machineId, unitsProduced, scrapProduced, uptime)
    SELECT CURDATE(), m.id, 0, 0, 0
    FROM Machine m
    WHERE NOT EXISTS (
        SELECT 1 FROM DailyIndicators d
        WHERE d.machineId = m.id AND d.date = CURDATE()
    )
    AND m.status != 'Stopped';  -- Only insert for machines not stopped

    -- Update today's production data, excluding machines with status 'Stopped'
    UPDATE DailyIndicators
    SET 
        unitsProduced = unitsProduced + FLOOR(5 + (RAND() * 500)), 
        scrapProduced = scrapProduced + FLOOR(RAND() * 21)
    WHERE date = CURDATE()
    AND machineId NOT IN (SELECT id FROM Machine WHERE status = 'Stopped');  -- Skip machines with status 'Stopped'
END $$

DELIMITER ;


DROP EVENT IF EXISTS UpdateProductionEvent;

DELIMITER $$

CREATE EVENT UpdateProductionEvent
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    CALL UpdateDailyProduction();
END$$

DELIMITER ;


--  Show running events to verify
SHOW EVENTS;
```

```mariaDB
ELIMITER $$

-- Event: Check KPIs below 50% every day
CREATE EVENT CheckKPIThreshold
ON SCHEDULE EVERY 1 DAY
DO
BEGIN
    INSERT INTO Notification (userId, type, text, machineId)
    SELECT m.technicianId, 'KPI_Failure', 
           CONCAT('KPI for Machine with code ', m.code, ' has been below 50% for 24 hours.'),
           m.id
    FROM dailyindicators k
    JOIN Machine m ON k.machineId = m.id
    WHERE k.value < 50
      AND k.timestamp <= NOW() - INTERVAL 24 HOUR
      AND NOT EXISTS (
          SELECT 1 FROM Notification n
          WHERE n.type = 'KPI_Failure' 
            AND n.userId = m.technicianId 
            AND n.text LIKE CONCAT('%', m.code, '%')
      );
END$$

-- Trigger: Notify on machine status change


CREATE TRIGGER MachineStatusChange
AFTER UPDATE ON Machine
FOR EACH ROW
BEGIN
    IF OLD.status != NEW.status THEN
        IF UPPER(NEW.status) = 'RUNNING' THEN
            INSERT INTO Notification (userId, type, text, machineId)
            VALUES (
                NEW.technicianId,
                'Machine_Start',
                CONCAT('Machine with code ', NEW.code, ' is now running.'),
                NEW.id
            );
        ELSEIF UPPER(NEW.status) = 'STOPPED' THEN
            INSERT INTO Notification (userId, type, text, machineId)
            VALUES (
                NEW.technicianId,
                'Machine_Stop',
                CONCAT('Machine with code ', NEW.code, ' has stopped.'),
                NEW.id
            );
        END IF;
    END IF;
END$$


-- Event: Check maintenance due
CREATE EVENT CheckMaintenanceDue
ON SCHEDULE EVERY 1 DAY
DO
BEGIN
    INSERT INTO Notification (userId, type, text, machineId)
    SELECT m.technicianId, 'Maintenance', 
           CONCAT('Maintenance is due for Machine with code ', m.code, '.'),
           m.id
    FROM Machine m
    WHERE m.nextService <= NOW()
      AND NOT EXISTS (
          SELECT 1 FROM Notification n
          WHERE n.type = 'Maintenance' 
            AND n.userId = m.technicianId 
            AND n.text LIKE CONCAT('%', m.code, '%')
      );
END$$

-- Trigger: Notify admins on user insert
CREATE TRIGGER NotifyAdminsOnUserInsert
AFTER INSERT ON User
FOR EACH ROW
BEGIN
    DECLARE adminId INT;
    DECLARE done INT DEFAULT 0;
    DECLARE adminCursor CURSOR FOR SELECT id FROM User WHERE roleId = 4;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    OPEN adminCursor;
    read_loop: LOOP
        FETCH adminCursor INTO adminId;
        IF done THEN
            LEAVE read_loop;
        END IF;

        INSERT INTO Notification (userId, type, text, machineId)
        VALUES (
            adminId,
            'User_Created',
            CONCAT('A new user (', NEW.firstname, ' ', NEW.lastname, ') with ID ', NEW.id, ' has been created.'),
            NULL
        );
    END LOOP;
    CLOSE adminCursor;
END$$

-- Trigger: Notify admins on user update
CREATE TRIGGER NotifyAdminsOnUserUpdate
AFTER UPDATE ON User
FOR EACH ROW
BEGIN
    DECLARE adminId INT;
    DECLARE done INT DEFAULT 0;
    DECLARE adminCursor CURSOR FOR SELECT id FROM User WHERE roleId = 4;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    OPEN adminCursor;
    read_loop: LOOP
        FETCH adminCursor INTO adminId;
        IF done THEN
            LEAVE read_loop;
        END IF;

        INSERT INTO Notification (userId, type, text, machineId)
        VALUES (
            adminId,
            'User_Updated',
            CONCAT('User (', NEW.firstname, ' ', NEW.lastname, ') with ID ', NEW.id, ' has been updated.'),
            NULL
        );
    END LOOP;
    CLOSE adminCursor;
END$$

-- Reset the delimiter
DELIMITER ;
```