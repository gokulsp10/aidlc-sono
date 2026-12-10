---
name: aidlc-aws
description: "Places a change on AWS using the account, region, and services the system already runs. Use when the story touches AWS compute, data, IAM, networking, or secrets."
---

# AWS

Apply this during architecture or development. Do not move the phase and do not deploy. `npx aidlc deploy run` dispatches the configured GitHub Actions workflow. It does not deploy to AWS. Report an AWS deploy only when the pipeline run shows it.

Read `cicd.system`, `aws.region`, and `aws.profile` in `.aidlc/aidlc.config.json`. Credentials stay in the environment variables named there (`AWS_PROFILE`, or the access key variables). Do not copy those values into the repo.

## Judgment

- Use the AWS services and account layout already in this repository. A feature does not add a second compute platform, a second database, or a second region.
- Identity is an IAM role the workload assumes. Long-lived access keys do not belong in source, stories, or container images. A developer profile belongs on the developer machine.
- Grant the smallest action set on the smallest resource. A policy on `*` is a bug unless the story explains why no resource-level constraint exists.
- Configuration that changes per environment is a parameter or a secrets-manager or parameter-store reference. The name is in source. The secret value is not.
- Infrastructure changes go through the tool already in the repo, usually Terraform, CloudFormation, CDK, or the SAM template next to the function. A console click is drift unless it is written back.
- Data services follow aidlc-data and aidlc-sql. RDS, Aurora, DynamoDB, or S3 stays the one the app already uses. Buckets are not public. Encryption follows the buckets beside them.
- The VPC, subnets, and security groups follow the existing network. Do not open `0.0.0.0/0` on a data port to unblock a laptop.
- Region is the configured region. Do not deploy a copy in another region inside a feature story.

## Do this

1. Find the existing infrastructure module for this workload and extend it.
2. Name the resource so its environment and owner match the neighbors.
3. Attach the role to the compute that needs it. Do not put the same policy on a user.
4. Keep the previous application version working during the rollout.
5. Send logs and metrics to the trail, log group, or metrics namespace the service already uses.
6. Hand pipeline stages to aidlc-cicd and the release dispatch to aidlc-github-release.

## Refuse

- Access keys, session tokens, or `.pem` files in the repository.
- A new account, organization, or multi-region design hidden in a feature.
- Claiming the stack exists because the template was edited. Existence comes from the pipeline or the apply the story records.
- A bucket policy or CORS rule that allows every origin because the UI failed once.
