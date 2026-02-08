import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as iam from 'aws-cdk-lib/aws-iam';

export class RingMyRoomStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. 電話番号をコマンドライン引数 (Context) から取得
    const targetPhoneNumber = this.node.tryGetContext('phoneNumber');

    if (!targetPhoneNumber) {
      throw new Error(
        '電話番号が設定されていません。デプロイ時に "-c phoneNumber=+8190xxxx" を付けてください。'
      );
    }

    // 2. Lambda関数の作成 (Python)
    const smsHandler = new lambda.Function(this, 'SwitchBotSmsHandler', {
      runtime: lambda.Runtime.PYTHON_3_9,
      code: lambda.Code.fromAsset('lambda'), // lambdaフォルダを参照
      handler: 'index.lambda_handler',
      environment: {
        TARGET_PHONE_NUMBER: targetPhoneNumber,
      },
    });

    // 3. SNS送信権限の付与
    smsHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['sns:Publish'],
      resources: ['*'],
    }));

    // 4. API Gateway (HTTP API) の作成
    const httpApi = new apigatewayv2.HttpApi(this, 'SwitchBotApi', {
      apiName: 'RingMyRoomApi',
      description: 'Endpoint for SwitchBot',
    });

    // 5. 統合 (API Gateway -> Lambda)
    httpApi.addRoutes({
      path: '/',
      methods: [apigatewayv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration(
        'SmsIntegration',
        smsHandler
      ),
    });

    // 6. 出力 (Webhook URL)
    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: httpApi.apiEndpoint,
      description: 'Webhook URL for IFTTT',
    });
  }
}