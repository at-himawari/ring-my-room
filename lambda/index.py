import json
import boto3
import os

sns = boto3.client('sns')

def lambda_handler(event, context):
    phone_number = os.environ.get('TARGET_PHONE_NUMBER')
    
    if not phone_number:
        print("Error: No phone number set.")
        return {'statusCode': 500, 'body': 'Config Error'}

    try:
        # SMS送信実行
        response = sns.publish(
            PhoneNumber=phone_number,
            Message='SwitchBotボタンが押されました！'
        )
        print(f"Success: {response}")
        return {
            'statusCode': 200,
            'body': json.dumps('SMS Sent')
        }
    except Exception as e:
        print(f"Error: {e}")
        return {
            'statusCode': 500,
            'body': json.dumps('Error')
        }