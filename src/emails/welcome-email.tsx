import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text
} from "@react-email/components";

type WelcomeEmailProps = {
  tenantName: string;
  responsibleName: string;
  loginUrl: string;
};

export function WelcomeEmail({
  tenantName,
  responsibleName,
  loginUrl
}: WelcomeEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Seu espaço na Víncula foi criado</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section>
            <Heading style={styles.heading}>Víncula</Heading>
            <Text style={styles.text}>Olá, {responsibleName}.</Text>
            <Text style={styles.text}>
              O espaço de {tenantName} foi criado com sucesso. Você já pode acessar
              o ambiente da casa e continuar a configuração inicial.
            </Text>
            <Button href={loginUrl} style={styles.button}>
              Acessar ambiente
            </Button>
            <Text style={styles.muted}>
              Se você não solicitou esse cadastro, ignore esta mensagem.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    margin: 0,
    backgroundColor: "#f7f5ef",
    color: "#171b24",
    fontFamily: "Arial, sans-serif"
  },
  container: {
    margin: "0 auto",
    padding: "32px 20px",
    maxWidth: "560px"
  },
  heading: {
    fontSize: "28px",
    lineHeight: "34px",
    margin: "0 0 24px",
    color: "#0b7f68"
  },
  text: {
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 16px"
  },
  muted: {
    fontSize: "13px",
    lineHeight: "20px",
    color: "#5f6673",
    margin: "24px 0 0"
  },
  button: {
    display: "inline-block",
    marginTop: "10px",
    padding: "12px 18px",
    backgroundColor: "#0b7f68",
    color: "#ffffff",
    borderRadius: "6px",
    fontSize: "14px",
    fontWeight: 700,
    textDecoration: "none"
  }
} as const;
