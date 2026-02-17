// ============================================================================
// ActuaryIQ Infrastructure (azd-compatible)
// Deploys: Static Web App, Function App (Python), Storage, RBAC
// Usage: azd up
// ============================================================================

targetScope = 'resourceGroup'

// ============================================================================
// PARAMETERS (azd-managed)
// ============================================================================

@minLength(1)
@maxLength(64)
@description('Name of the azd environment (used for resource naming)')
param environmentName string

@description('Azure region for resources')
param location string

// ============================================================================
// PARAMETERS (user-configured via azd env set)
// ============================================================================

@description('Azure AI Foundry project endpoint')
param aiProjectEndpoint string

@description('Agent name in Azure AI Foundry')
param agentName string = 'ActuarialRiskAndCapitalAgent'

@description('Azure AI Model deployment name')
param modelDeploymentName string = 'gpt-4.1'

@description('Static Web App SKU')
@allowed(['Free', 'Standard'])
param staticWebAppSku string = 'Free'

@description('Function App Python version')
param pythonVersion string = '3.11'

// ============================================================================
// VARIABLES
// ============================================================================

var abbrs = loadJsonContent('abbreviations.json')
var resourceToken = toLower(uniqueString(resourceGroup().id, environmentName, location))
var tags = {
  'azd-env-name': environmentName
}

var functionAppName = '${abbrs.webSitesFunctions}${environmentName}-${resourceToken}'
var appServicePlanName = '${abbrs.webServerFarms}${environmentName}-${resourceToken}'
var storageAccountName = '${abbrs.storageStorageAccounts}${resourceToken}'
var staticWebAppName = '${abbrs.webStaticSites}${environmentName}-${resourceToken}'
var appInsightsName = '${abbrs.insightsComponents}${environmentName}-${resourceToken}'
var logAnalyticsName = '${abbrs.operationalInsightsWorkspaces}${environmentName}-${resourceToken}'

// ============================================================================
// LOG ANALYTICS + APPLICATION INSIGHTS
// ============================================================================

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

// ============================================================================
// STORAGE ACCOUNT (for Function App)
// ============================================================================

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: storageAccountName
  location: location
  tags: tags
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

// ============================================================================
// APP SERVICE PLAN (Flex Consumption for Python Functions)
// ============================================================================

resource appServicePlan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: appServicePlanName
  location: location
  tags: tags
  kind: 'functionapp'
  sku: {
    name: 'FC1'
    tier: 'FlexConsumption'
  }
  properties: {
    reserved: true
  }
}

// ============================================================================
// FUNCTION APP
// ============================================================================

// Blob service reference for Flex Consumption deployment storage
resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-01-01' = {
  parent: storageAccount
  name: 'default'
}

// Container for Function App deployment packages
resource deploymentContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-01-01' = {
  parent: blobService
  name: 'app-package-${functionAppName}'
  properties: {
    publicAccess: 'None'
  }
}

resource functionApp 'Microsoft.Web/sites@2024-04-01' = {
  name: functionAppName
  location: location
  tags: union(tags, {
    'azd-service-name': 'api'
  })
  kind: 'functionapp,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      cors: {
        allowedOrigins: [
          'https://${staticWebApp.properties.defaultHostname}'
          'http://localhost:5173'
        ]
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'AzureWebJobsStorage__accountName'
          value: storageAccount.name
        }
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.properties.ConnectionString
        }
        {
          name: 'AZURE_AI_PROJECT_ENDPOINT'
          value: aiProjectEndpoint
        }
        {
          name: 'AGENT_NAME_ACTUARIAL_RISK'
          value: agentName
        }
        {
          name: 'AZURE_AI_MODEL_DEPLOYMENT_NAME'
          value: modelDeploymentName
        }
      ]
    }
    functionAppConfig: {
      deployment: {
        storage: {
          type: 'blobContainer'
          value: '${storageAccount.properties.primaryEndpoints.blob}app-package-${functionAppName}'
          authentication: {
            type: 'SystemAssignedIdentity'
          }
        }
      }
      scaleAndConcurrency: {
        maximumInstanceCount: 100
        instanceMemoryMB: 2048
      }
      runtime: {
        name: 'python'
        version: pythonVersion
      }
    }
  }
}

// Storage Blob Data Owner for the Function App (required for Flex Consumption deployment)
resource roleStorageBlobDataOwner 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(functionApp.id, 'StorageBlobDataOwner', storageAccount.id)
  scope: storageAccount
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b')
  }
}

// ============================================================================
// STATIC WEB APP (React Dashboard)
// ============================================================================

resource staticWebApp 'Microsoft.Web/staticSites@2023-01-01' = {
  name: staticWebAppName
  location: location
  tags: union(tags, {
    'azd-service-name': 'web'
  })
  sku: {
    name: staticWebAppSku
  }
  properties: {
    buildProperties: {
      appLocation: '/actuaryiq-dashboard'
      outputLocation: 'dist'
      apiLocation: ''
    }
  }
}

// ============================================================================
// ROLE ASSIGNMENTS
// Function App Managed Identity → Azure AI Services & Foundry permissions
// ============================================================================

// Cognitive Services OpenAI User
resource roleOpenAIUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(functionApp.id, 'CognitiveServicesOpenAIUser', resourceGroup().id)
  scope: resourceGroup()
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '5e0bd9bd-7b93-4f28-af87-19fc36ad61bd')
  }
}

// Cognitive Services User
resource roleCognitiveServicesUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(functionApp.id, 'CognitiveServicesUser', resourceGroup().id)
  scope: resourceGroup()
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'a97b65f3-24c7-4388-baec-2e87135dc908')
  }
}

// Azure AI Developer
resource roleAIDeveloper 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(functionApp.id, 'AzureAIDeveloper', resourceGroup().id)
  scope: resourceGroup()
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '64702f94-c441-49e6-a78b-ef80e0188fee')
  }
}

// Azure AI Inference Deployment Operator
resource roleInferenceOperator 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(functionApp.id, 'AzureAIInferenceDeploymentOperator', resourceGroup().id)
  scope: resourceGroup()
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '3afb7f49-54cb-416e-8c09-6dc049efa503')
  }
}

// ============================================================================
// OUTPUTS (azd stores these as environment variables)
// ============================================================================

output AZURE_FUNCTION_APP_NAME string = functionApp.name
output AZURE_FUNCTION_URI string = 'https://${functionApp.properties.defaultHostName}'
output AZURE_FUNCTION_PRINCIPAL_ID string = functionApp.identity.principalId
output AZURE_STATIC_WEB_APP_NAME string = staticWebApp.name
output AZURE_STATIC_WEB_APP_URI string = 'https://${staticWebApp.properties.defaultHostname}'
output AZURE_STORAGE_ACCOUNT_NAME string = storageAccount.name
output AZURE_APP_INSIGHTS_NAME string = appInsights.name
