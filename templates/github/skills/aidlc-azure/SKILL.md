---
name: aidlc-azure
description: "Places a change on Azure using the services, identity, and region the system already runs. Use when the story touches Azure resources, App Service, Functions, containers, data, or Key Vault."
---

# Azure

Apply this during architecture or development. Do not move the phase and do not deploy. `npx aidlc deploy run` dispatches the configured GitHub Actions workflow. It does not deploy to Azure. Report an Azure deploy only when the pipeline run shows it.

Read `cicd.system` in `.aidlc/aidlc.config.json`. When it is `azure-devops`, the pipeline skill is aidlc-cicd. Organization URL and project name may be in that config. Tokens stay in the environment named there.

## Judgment

- Use the Azure services this repository already deploys. A feature story does not introduce a second compute platform, a second database engine, or a second region.
- Prefer managed identity for Azure-to-Azure calls. A client secret or a storage key in source, in a story, or in an app setting committed to git is a defect.
- Configuration that changes per environment is an app setting or Key Vault reference. The name is in the repo. The value is not.
- Network and identity follow the existing pattern: private endpoints, VNet integration, and the resource group layout already in the infrastructure code. Do not draw a new subscription strategy inside one story.
- Infrastructure changes go through the tool already in the repo, usually Bicep or Terraform. A hand-made change in the portal is drift unless the story is an emergency and someone writes the same change back into source.
- Data services follow aidlc-data and aidlc-sql. Azure SQL, PostgreSQL, Cosmos DB, or Storage stays the one the app already uses.
- Scale and SKU changes need a measurement or a limit the story names. Do not resize production as a side effect of a feature.
- Secrets in Key Vault are referenced. They are not copied into pipeline YAML or `.aidlc/`.

## Do this

1. Find the existing Bicep, Terraform, or Azure Developer CLI definition for this app and extend it.
2. Give the new resource a name, region, and identity that match its neighbors.
3. Grant the smallest role on the smallest scope that lets the workload run. Name the role in the infrastructure code.
4. Keep the previous version of the app able to run while the new infrastructure rolls out.
5. State how the change is observed: the existing Application Insights or Log Analytics workspace, not a new telemetry product.
6. Hand the pipeline stages to aidlc-cicd and the release dispatch to aidlc-github-release.

## Refuse

- A connection string or SAS token committed to the repository.
- A new subscription, tenant, or hub network as part of a feature.
- Claiming the Azure resource exists because the template was written. Existence comes from the pipeline or the infrastructure apply the story records.
- Opening a data store to the public internet to make a developer machine work. Use the project's existing private access path.
