import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { canViewFinances, canManageOperations, canRecordActivities } from '../middleware/rbac';
import { requireFarmAccess } from '../middleware/farmAccess';
import { upload } from '../middleware/upload';

// Controllers
import * as authCtrl from '../controllers/authController';
import * as farmCtrl from '../controllers/farmController';
import * as parcelCtrl from '../controllers/parcelController';
import * as cropCtrl from '../controllers/cropController';
import * as liveCtrl from '../controllers/livestockController';
import * as invCtrl from '../controllers/inventoryController';
import * as whCtrl from '../controllers/warehouseController';
import * as machCtrl from '../controllers/machineryController';
import * as labourCtrl from '../controllers/labourController';
import * as taskCtrl from '../controllers/taskController';
import * as harvestCtrl from '../controllers/harvestController';
import * as salesCtrl from '../controllers/salesController';
import * as finCtrl from '../controllers/financeController';
import * as marketCtrl from '../controllers/marketController';
import * as weatherCtrl from '../controllers/weatherController';
import * as satCtrl from '../controllers/satelliteController';
import * as diseaseCtrl from '../controllers/diseaseController';
import * as aiCtrl from '../controllers/aiController';
import * as chiefCtrl from '../controllers/chiefFarmManagerController';
import * as zimCtrl from '../controllers/zimbabweController';
import * as learnCtrl from '../controllers/learningController';
import * as commCtrl from '../controllers/communityController';
import * as consultCtrl from '../controllers/consultationController';
import * as notifCtrl from '../controllers/notificationsController';
import * as syncCtrl from '../controllers/syncController';
import * as repCtrl from '../controllers/reportsController';
import * as recordsCtrl from '../controllers/recordsController';

const router = Router();
const farmAccess = requireFarmAccess();
const farmParamAccess = requireFarmAccess({ paramIsFarmId: true });

// --- 1. Public Endpoints ---
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/traceability/public/:token', harvestCtrl.getPublicTraceability);

// --- 2. Authenticated Endpoints ---
router.use(authenticate);

// Auth Profile
router.get('/auth/me', authCtrl.getMe);

// Farms
router.get('/farms', farmCtrl.getFarms);
router.get('/farms/:id', farmParamAccess, farmCtrl.getFarmById);
router.post('/farms', farmCtrl.createFarm);

// Parcels & Soil
router.get('/parcels', farmAccess, parcelCtrl.getParcels);
router.post('/parcels', farmAccess, canManageOperations, parcelCtrl.createParcel);
router.patch('/parcels/:id/boundary', canManageOperations, parcelCtrl.updateParcelBoundary);
router.get('/parcels/:parcelId/soil-tests', farmAccess, parcelCtrl.getSoilTests);
router.post('/parcels/soil-tests', farmAccess, canManageOperations, parcelCtrl.createSoilTest);

// Crops & Activities
router.get('/crops', cropCtrl.getCrops);
router.get('/crops/cycles', farmAccess, cropCtrl.getCropCycles);
router.post('/crops/cycles', farmAccess, canManageOperations, cropCtrl.createCropCycle);
router.get('/crops/activities', farmAccess, cropCtrl.getCropActivities);
router.post('/crops/activities', farmAccess, canRecordActivities, cropCtrl.recordCropActivity);

// Livestock
router.get('/livestock', farmAccess, liveCtrl.getLivestock);
router.post('/livestock', farmAccess, canManageOperations, liveCtrl.createLivestock);
router.post('/livestock/health', farmAccess, canRecordActivities, liveCtrl.recordLivestockHealth);
router.post('/livestock/production', farmAccess, canRecordActivities, liveCtrl.recordLivestockProduction);

// Inventory
router.get('/inventory', farmAccess, invCtrl.getInventory);
router.post('/inventory/items', farmAccess, canManageOperations, invCtrl.createInventoryItem);
router.post('/inventory/transactions', farmAccess, canRecordActivities, invCtrl.recordInventoryTransaction);

// Warehouses & Storage
router.get('/warehouses', farmAccess, whCtrl.getWarehouses);
router.post('/warehouses', farmAccess, canManageOperations, whCtrl.createWarehouse);
router.post('/warehouses/transactions', farmAccess, canRecordActivities, whCtrl.recordStorageTransaction);

// Machinery
router.get('/machinery', farmAccess, machCtrl.getMachinery);
router.post('/machinery', farmAccess, canManageOperations, machCtrl.createMachinery);
router.post('/machinery/maintenance', farmAccess, canManageOperations, machCtrl.recordMaintenance);
router.post('/machinery/fuel', farmAccess, canRecordActivities, machCtrl.recordFuel);

// Labour
router.get('/labour/workers', farmAccess, labourCtrl.getWorkers);
router.post('/labour/workers', farmAccess, canManageOperations, labourCtrl.createWorker);
router.post('/labour/attendance', farmAccess, canRecordActivities, labourCtrl.recordAttendance);

// Tasks
router.get('/tasks', farmAccess, taskCtrl.getTasks);
router.post('/tasks', farmAccess, canRecordActivities, taskCtrl.createTask);
router.patch('/tasks/:id/status', canRecordActivities, taskCtrl.updateTaskStatus);

// Harvests & Traceability
router.get('/harvests', farmAccess, harvestCtrl.getHarvests);
router.post('/harvests', farmAccess, canRecordActivities, harvestCtrl.recordHarvest);

// Sales & Customers
router.get('/sales/customers', farmAccess, salesCtrl.getCustomers);
router.post('/sales/customers', farmAccess, canManageOperations, salesCtrl.createCustomer);
router.get('/sales', farmAccess, canViewFinances, salesCtrl.getSales);
router.post('/sales', farmAccess, canManageOperations, salesCtrl.recordSale);

// Finance (Read: owners, managers, auditors; Write: owners & managers only)
router.get('/finance/overview', farmAccess, canViewFinances, finCtrl.getFinancialOverview);
router.get('/finance/expenses', farmAccess, canViewFinances, finCtrl.getExpenses);
router.post('/finance/expenses', farmAccess, canManageOperations, finCtrl.recordExpense);

// Markets
router.get('/markets/prices', marketCtrl.getMarketPrices);
router.get('/markets/recommendations', marketCtrl.getMarketRecommendations);

// Weather & Irrigation
router.get('/weather', farmAccess, weatherCtrl.getWeather);

// Satellite & NDVI
router.get('/satellite', farmAccess, satCtrl.getSatelliteMonitoring);

// AI Crop Disease Vision
router.get('/disease/scans', farmAccess, diseaseCtrl.getDiseaseScans);
router.post('/disease/scan', upload.single('photo'), farmAccess, diseaseCtrl.scanCropDisease);

// AI Advisor & Conversations
router.get('/ai/conversations', aiCtrl.getConversations);
router.get('/ai/conversations/:id/messages', aiCtrl.getConversationMessages);
router.post('/ai/message', farmAccess, aiCtrl.sendAIMessage);

// Chief Farm Manager
router.get('/chief-manager/briefing', farmAccess, chiefCtrl.getChiefManagerBriefing);

// Zimbabwe Specialized Intelligence
router.get('/zimbabwe/agro-regions', zimCtrl.getAgroRegions);
router.get('/zimbabwe/tobacco', farmAccess, zimCtrl.getTobaccoBatches);
router.post('/zimbabwe/tobacco', farmAccess, canManageOperations, zimCtrl.createTobaccoBatch);
router.get('/zimbabwe/contract-farming', farmAccess, zimCtrl.getContractFarming);
router.post('/zimbabwe/contract-farming', farmAccess, canManageOperations, zimCtrl.createContractFarming);

// Learning Center
router.get('/learning/resources', learnCtrl.getLearningResources);

// Community Forum
router.get('/community/posts', commCtrl.getCommunityPosts);
router.post('/community/posts', commCtrl.createCommunityPost);
router.get('/community/posts/:id/comments', commCtrl.getPostComments);
router.post('/community/posts/:id/comments', commCtrl.addPostComment);

// Expert Consultations
router.get('/consultations', consultCtrl.getConsultations);
router.post('/consultations', consultCtrl.createConsultation);
router.get('/consultations/:id/messages', consultCtrl.getConsultationMessages);
router.post('/consultations/:id/messages', consultCtrl.sendConsultationMessage);

// Notifications
router.get('/notifications', notifCtrl.getNotifications);
router.patch('/notifications/:id/read', notifCtrl.markNotificationRead);

// Offline Synchronization
router.post('/sync/offline', syncCtrl.syncOfflineData);

// Reporting & Analytics
router.get('/reports/analytics', farmAccess, canViewFinances, repCtrl.getFarmAnalyticsReport);

// Generic record editing (role + farm-ownership checks inside controller)
router.put('/records/:entity/:id', recordsCtrl.updateRecord);
router.delete('/records/:entity/:id', recordsCtrl.deleteRecord);

export default router;
